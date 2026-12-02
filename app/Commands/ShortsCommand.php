<?php

namespace App\Commands;

use App\Ai\Agents\ShortsPicker;
use App\Episode;
use Illuminate\Support\Facades\Process;
use LaravelZero\Framework\Commands\Command;

class ShortsCommand extends Command
{
    protected $signature = 'shorts {slug}
        {--pick : Let Claude choose the shorts again, even if episode.json has them}
        {--only= : Render only short N (1-based)}
        {--tries=3}';

    protected $description = "Cut 1-3 YouTube Shorts from the episode's climaxes, re-framed natively for 9:16 (after render)";

    public function handle(): int
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        $dir = Episode::dir($slug);

        if (array_filter($ep['chapters'], fn ($c) => ! isset($c['duration'], $c['audio']))) {
            $this->error('Shorts reuse the narration: voice the episode first (boang voice).');

            return self::FAILURE;
        }

        if (empty($ep['shorts']) || $this->option('pick')) {
            $shorts = $this->pick($ep);
            if (! $shorts) {
                return self::FAILURE;
            }
            // the picks don't change the long form: keep episode.json's time so `next` doesn't ask to re-render it
            $file = "$dir/episode.json";
            $mtime = filemtime($file);
            $ep['shorts'] = $shorts;
            Episode::save($slug, $ep);
            touch($file, $mtime);
        }

        @mkdir("$dir/shorts", 0755, true);
        $renderer = Process::path(config('boang.renderer'))->forever();
        $stream = fn ($type, $line) => $this->output->write($line);
        foreach ($ep['shorts'] as $i => $short) {
            $n = $i + 1;
            if ($this->option('only') && (int) $this->option('only') !== $n) {
                continue;
            }
            $props = tempnam(sys_get_temp_dir(), 'props').'.json';
            file_put_contents($props, json_encode(['slug' => $slug, 'short' => $i] + $ep, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));
            $raw = "$dir/shorts/$n.raw.mp4";
            $cmd = ['npx', 'remotion', 'render', 'src/index.ts', 'Short', $raw, "--props=$props", "--public-dir=$dir", '--gl=angle', '--crf=14'];
            if (! $renderer->run($cmd, $stream)->successful()) {
                return self::FAILURE;
            }
            // upload-ready: YouTube plays at -14 LUFS
            $master = Process::run(['ffmpeg', '-loglevel', 'error', '-y', '-i', $raw, '-c:v', 'copy', '-af', 'loudnorm=I=-14:TP=-1:LRA=11', '-c:a', 'aac', '-b:a', '192k', "$dir/shorts/$n.mp4"]);
            if (! $master->successful()) {
                $this->error($master->errorOutput());

                return self::FAILURE;
            }
            @unlink($raw);
            $this->info("Short $n: $dir/shorts/$n.mp4 · {$short['title']}");
        }
        $this->line('On upload, set each Short\'s "Related video" to the full episode: that is the link the end card points to.');

        return self::SUCCESS;
    }

    /** Asks Claude for the shorts, retrying with the problems until they hold. */
    private function pick(array $ep): ?array
    {
        $list = [];
        foreach ($ep['chapters'] as $c => $chapter) {
            $list[] = "\n## Chapter $c: {$chapter['title']}".($c === count($ep['chapters']) - 1 ? ' (final chapter)' : '');
            foreach ($chapter['scenes'] as $s => $scene) {
                $list[] = sprintf('ch %d · scene %d · %.1fs · [%s] %s', $c, $s, self::seconds($ep, $c, $s, $s), $scene['kind'], $scene['narration']);
            }
        }
        $message = "Episode: {$ep['title']}\n".implode("\n", $list);
        for ($try = 1; $try <= (int) $this->option('tries'); $try++) {
            $this->line("Picking shorts (attempt $try)...");
            $shorts = (new ShortsPicker(file_get_contents(base_path('prompts/shorts.md'))))->prompt($message)['shorts'];
            $problems = self::problems($ep, $shorts);
            if (! $problems) {
                return $shorts;
            }
            $this->warn('Rejected: '.implode(' ', $problems));
            $message .= "\n\nYour previous picks were rejected:\n- ".implode("\n- ", $problems)."\nPrevious picks:\n".json_encode($shorts);
        }
        $this->error('Could not pick valid shorts.');

        return null;
    }

    /** What's wrong with a set of picks (LLM output): empty when they can be rendered. */
    public static function problems(array $ep, array $shorts): array
    {
        $out = [];
        if (count($shorts) < 1 || count($shorts) > 3) {
            $out[] = 'Pick 1-3 shorts.';
        }
        foreach ($shorts as $i => $short) {
            $n = $i + 1;
            if (trim($short['title'] ?? '') === '' || ! count(Episode::words($short['hook'] ?? '')) || count(Episode::words($short['hook'])) > 6) {
                $out[] = "Short $n needs a title and a 2-5 word hook.";
            }
            $clips = $short['clips'] ?? [];
            if (count($clips) < 1 || count($clips) > 5) {
                $out[] = "Short $n needs 1-5 clips.";
            }
            foreach (array_slice($clips, 1) as $k => $clip) {
                $prev = $clips[$k];
                if ($clip['chapter'] < $prev['chapter'] || ($clip['chapter'] === $prev['chapter'] && $clip['from'] <= $prev['to'])) {
                    $out[] = "Short $n: clip ".($k + 2).' goes back in the story; keep clips in story order.';
                } elseif ($clip['chapter'] !== $prev['chapter'] && trim($clip['bridge'] ?? '') === '') {
                    $out[] = "Short $n jumps to chapter {$clip['chapter']} without a `bridge` (the time-skip typed between them, e.g. \"TWO DAYS LATER\").";
                }
            }
            $total = 0;
            foreach ($short['clips'] ?? [] as $clip) {
                $scenes = $ep['chapters'][$clip['chapter']]['scenes'] ?? [];
                if ($clip['from'] < 0 || $clip['from'] > $clip['to'] || $clip['to'] >= count($scenes)) {
                    $out[] = "Short $n: chapter {$clip['chapter']} has no scenes {$clip['from']}..{$clip['to']}.";

                    continue 2;
                }
                $total += self::seconds($ep, $clip['chapter'], $clip['from'], $clip['to']);
            }
            if ($total < 45 || $total > 120) {
                $out[] = sprintf('Short %d runs %.0fs of narration; a complete story takes 60-100s.', $n, $total);
            }
        }

        return $out;
    }

    /** Seconds from scene $from's start to scene $to's end, as renderer/src/timeline.ts times a voiced chapter. */
    private static function seconds(array $ep, int $c, int $from, int $to): float
    {
        $scenes = $ep['chapters'][$c]['scenes'];
        $end = $scenes[$to + 1]['start'] ?? $ep['chapters'][$c]['duration'] + 0.6;

        return $end - $scenes[$from]['start'];
    }
}
