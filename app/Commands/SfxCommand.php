<?php

namespace App\Commands;

use App\Episode;
use App\Services\ElevenLabs;
use Illuminate\Support\Facades\Process;
use LaravelZero\Framework\Commands\Command;

class SfxCommand extends Command
{
    protected $signature = 'sfx {slug} {--no-earshot : Generate every cue with ElevenLabs}';

    protected $description = "Sound every cue: earshot's open-source bank when it truly matches, ElevenLabs otherwise (cached by prompt)";

    public function handle(ElevenLabs $eleven): int
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        $dir = Episode::dir($slug);
        @mkdir("$dir/sfx", 0755, true);

        // every cue, keyed by prompt; reuse whatever is already on disk (either source)
        $files = [];
        foreach ($ep['chapters'] as $chapter) {
            foreach ($chapter['scenes'] as $scene) {
                foreach ($scene['beats'] as $beat) {
                    if (! empty($beat['sfx'])) {
                        $hash = substr(md5(strtolower(trim($beat['sfx']))), 0, 12);
                        $files[$beat['sfx']] = is_file("$dir/sfx/$hash.wav") ? "sfx/$hash.wav" : (is_file("$dir/sfx/$hash.mp3") ? "sfx/$hash.mp3" : null);
                    }
                }
            }
        }
        $todo = array_keys(array_filter($files, fn ($f) => $f === null));

        if ($todo && ! $this->option('no-earshot') && is_file(config('boang.earshot'))) {
            $this->line('Listening through the earshot bank for '.count($todo).' cues...');
            $cues = tempnam(sys_get_temp_dir(), 'cues');
            file_put_contents($cues, json_encode(array_map(fn ($p) => ['prompt' => $p, 'file' => 'sfx/'.substr(md5(strtolower(trim($p))), 0, 12).'.wav'], $todo)));
            $run = Process::forever()->run([config('boang.earshot'), base_path('scripts/earshot_sfx.py'), $cues, $dir, getenv('HOME').'/.cache/boang/earshot-bank']);
            if ($run->successful()) {
                foreach (json_decode(trim(collect(explode("\n", trim($run->output())))->last()), true) ?? [] as $hit) {
                    $files[$hit['prompt']] = $hit['file'];
                    $this->line(sprintf('  earshot  %-24s z %+.1f  %s', $hit['sound'], $hit['z'], $hit['prompt']));
                }
            } else {
                $this->warn('earshot failed, using ElevenLabs for everything: '.trim($run->errorOutput()));
            }
        }

        foreach (array_keys(array_filter($files, fn ($f) => $f === null)) as $prompt) {
            $file = 'sfx/'.substr(md5(strtolower(trim($prompt))), 0, 12).'.mp3';
            $this->line("  11labs   {$prompt}");
            file_put_contents("$dir/$file", $eleven->sound($prompt));
            $files[$prompt] = $file;
        }

        foreach ($ep['chapters'] as &$chapter) {
            foreach ($chapter['scenes'] as &$scene) {
                foreach ($scene['beats'] as &$beat) {
                    $beat['sfx_file'] = empty($beat['sfx']) ? null : $files[$beat['sfx']];
                }
            }
        }
        unset($chapter, $scene, $beat);

        Episode::save($slug, $ep);
        $this->info('Sound effects ready ('.count($todo).' new).');

        return self::SUCCESS;
    }
}
