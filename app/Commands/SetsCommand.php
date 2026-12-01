<?php

namespace App\Commands;

use App\Ai\Agents\SetDesigner;
use App\Episode;
use Illuminate\Support\Facades\Process;
use LaravelZero\Framework\Commands\Command;

class SetsCommand extends Command
{
    protected $signature = 'sets {slug} {--force : Redesign even if the episode already has them} {--only= : sets or details} {--tries=3}';

    protected $description = "Design the episode's own sets and story details (episodes/{slug}/components) on the shared theme";

    public function handle(): int
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        $dir = Episode::dir($slug).'/components';
        $only = $this->option('only');
        $kit = "\n\n# renderer/src/theme/kit.tsx\n```tsx\n".file_get_contents(config('boang.renderer').'/src/theme/kit.tsx')."\n```";

        if ($only !== 'details') {
            if (empty($ep['locations'])) {
                $this->error('episode.json has no `locations`. Write the episode with `boang new` (the outline plans them).');

                return self::FAILURE;
            }
            $ok = $this->design(
                "{$dir}/sets.tsx", 'SETS', array_column($ep['locations'], 'id'),
                file_get_contents(base_path('prompts/sets.md')).$kit
                    ."\n\n# Reference: a finished episode's sets.tsx\n```tsx\n".file_get_contents(config('boang.reference_sets'))."\n```",
                "Episode: {$ep['title']}\n\nLocations (one SETS entry per id):\n".json_encode($ep['locations'], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
                $slug,
            );
            if (! $ok) {
                return self::FAILURE;
            }
        }

        if ($only !== 'sets') {
            if (empty($ep['details'])) {
                $this->warn('episode.json declares no `details`: nothing the narration names will be animated beyond poses. Re-stage with `boang stage` to plan them.');

                return self::SUCCESS;
            }
            $ok = $this->design(
                "{$dir}/details.tsx", 'DETAILS', array_column($ep['details'], 'id'),
                file_get_contents(base_path('prompts/details.md')).$kit
                    ."\n\n# This episode's sets.tsx (where everything stands)\n```tsx\n".file_get_contents("{$dir}/sets.tsx")."\n```"
                    ."\n\n# Reference: a finished episode's details.tsx\n```tsx\n".file_get_contents(config('boang.reference_details'))."\n```",
                "Episode: {$ep['title']}\n\nLocations:\n".json_encode($ep['locations'] ?? [], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
                    ."\n\nDetails (one DETAILS entry per id):\n".json_encode($ep['details'], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
                    ."\n\nHow the scenes use them (cues are beats with `prop`, held items are `hold`):\n".json_encode(self::usage($ep), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE),
                $slug,
            );
            if (! $ok) {
                return self::FAILURE;
            }
        }

        return self::SUCCESS;
    }

    /** Writes one components file with the designer, retrying until every id is present and it type-checks. */
    private function design(string $file, string $export, array $ids, string $instructions, string $message, string $slug): bool
    {
        if (is_file($file) && ! $this->option('force')) {
            $this->info("Exists: {$file} (use --force to redesign).");

            return true;
        }
        @mkdir(dirname($file), 0755, true);
        for ($try = 1; $try <= (int) $this->option('tries'); $try++) {
            $this->line('Designing '.basename($file)." (attempt {$try})...");
            $code = (new SetDesigner($instructions))->prompt($message)['code'];
            file_put_contents($file, $code);

            $missing = array_filter($ids, fn ($id) => ! preg_match('/\b'.preg_quote($id, '/').'\s*:/', $code));
            $tsc = Process::path(config('boang.renderer'))->run(['npx', 'tsc', '--noEmit']);
            $errors = collect(explode("\n", $tsc->output()))->filter(fn ($l) => str_contains($l, "episodes/{$slug}/"))->implode("\n");
            if (! $missing && $errors === '') {
                $this->info("Wrote {$file}");

                return true;
            }
            $this->warn('Rejected: '.($missing ? 'missing '.implode(', ', $missing).'. ' : '').($errors ? "type errors:\n{$errors}" : ''));
            $message .= "\n\nYour previous file was rejected. Return the whole corrected file.\n"
                .($missing ? "Missing {$export} entries: ".implode(', ', $missing)."\n" : '')
                .($errors ? "TypeScript errors:\n{$errors}\n" : '')
                ."Previous file:\n```tsx\n{$code}\n```";
        }
        $this->error("Could not produce a type-checking {$file}; the last attempt is in it.");

        return false;
    }

    /** Per scene: the narration, set, and which details it places, cues (on which words) and puts in hands. */
    private static function usage(array $ep): array
    {
        $out = [];
        foreach ($ep['chapters'] as $chapter) {
            foreach ($chapter['scenes'] as $scene) {
                $words = Episode::words($scene['narration']);
                $cues = array_values(array_filter(array_map(fn ($b) => empty($b['prop']) ? null : $b['prop'].' @ "'.($words[$b['word']] ?? '?').'"', $scene['beats'])));
                $held = array_values(array_unique(array_filter(array_merge(
                    array_map(fn ($a) => $a['hold'] ?? null, $scene['actors']),
                    array_map(fn ($b) => ($b['hold'] ?? 'none') === 'none' ? null : $b['hold'], $scene['beats']),
                ))));
                if ($scene['props'] || $held) {
                    $out[] = array_filter(['narration' => $scene['narration'], 'set' => $scene['set'], 'kind' => $scene['kind'], 'focus' => $scene['focus'] ?? null,
                        'props' => array_map(fn ($p) => $p['kind'].' @ x '.$p['x'], $scene['props']), 'cues' => $cues, 'held' => $held]);
                }
            }
        }

        return $out;
    }
}
