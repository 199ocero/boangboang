<?php

namespace App\Commands;

use App\Episode;
use App\Services\ElevenLabs;
use LaravelZero\Framework\Commands\Command;

class SfxCommand extends Command
{
    protected $signature = 'sfx {slug}';

    protected $description = 'Generate every sound effect cue with ElevenLabs (cached by prompt)';

    public function handle(ElevenLabs $eleven): void
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        $dir = Episode::dir($slug);
        @mkdir("$dir/sfx", 0755, true);
        $made = 0;

        foreach ($ep['chapters'] as &$chapter) {
            foreach ($chapter['scenes'] as &$scene) {
                foreach ($scene['beats'] as &$beat) {
                    if (empty($beat['sfx'])) {
                        continue;
                    }
                    $file = 'sfx/'.substr(md5(strtolower(trim($beat['sfx']))), 0, 12).'.mp3';
                    if (! is_file("$dir/$file")) {
                        $this->line("  {$beat['sfx']}");
                        file_put_contents("$dir/$file", $eleven->sound($beat['sfx']));
                        $made++;
                    }
                    $beat['sfx_file'] = $file;
                }
            }
        }
        unset($chapter, $scene, $beat);

        Episode::save($slug, $ep);
        $this->info("Sound effects ready ({$made} new).");
    }
}
