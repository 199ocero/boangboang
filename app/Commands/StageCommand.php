<?php

namespace App\Commands;

use App\Ai\Agents\SceneWriter;
use App\Episode;
use App\Series;
use LaravelZero\Framework\Commands\Command;

class StageCommand extends Command
{
    protected $signature = 'stage {slug} {--chapter= : Only this chapter (1-based)}';

    protected $description = 'Re-stage an episode (locations, acting, camera, props, sound cues) keeping its narration and voice';

    /** Staging fields the writer may change; narration, tone, cards and voice timings stay as recorded. */
    private const STAGING = ['set', 'camera', 'focus', 'actors', 'props', 'beats'];

    public function handle(): int
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        if (empty($ep['locations'])) {
            $this->error('episode.json has no `locations`; add them (id, name, description) first.');

            return self::FAILURE;
        }
        $instructions = file_get_contents(base_path('prompts/writer.md'))
            .(! empty($ep['series']) ? "\n\n".Series::context($ep['series']) : '');
        $ids = array_column($ep['locations'], 'id');
        $plan = json_encode(['title' => $ep['title'], 'cast' => $ep['cast'], 'locations' => $ep['locations'],
            'chapters' => array_column($ep['chapters'], 'title')], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);
        $only = $this->option('chapter');

        foreach ($ep['chapters'] as $i => &$chapter) {
            $n = $i + 1;
            if ($only && (int) $only !== $n) {
                continue;
            }
            $fixed = array_map(fn ($s) => ['narration' => $s['narration'], 'tone' => $s['tone'] ?? null, 'kind' => $s['kind'], 'card' => $s['card'] ?? null], $chapter['scenes']);
            $count = count($fixed);
            $this->line("Staging chapter {$n}: {$chapter['title']} ({$count} scenes)...");

            for ($try = 1; $try <= 2; $try++) {
                $result = (new SceneWriter($instructions, $ids))->prompt(
                    "Episode plan:\n{$plan}\n\n"
                    .(! empty($ep['details']) ? "Details declared so far (reuse these ids; keep what was fitted or changed in place):\n".json_encode($ep['details'], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)."\n\n" : '')
                    ."RE-STAGE chapter {$n}, \"{$chapter['title']}\". The narration is already voiced, so return exactly {$count} scenes, "
                    .'in this order, copying each narration, tone, kind and card VERBATIM. Change only the staging: set (a location id), '
                    .'camera, focus, actors, props and beats. Act out every line (see "Act out the narration"): every actor on screen '
                    .'gets an action or expression beat every 4-6 words, the action literally performing what the narrator says. '
                    .'Animate every detail the narration names (see "Animate every detail"): every object, number, state change, time and sound gets a detail, a cue, an insert or an sfx on the word that names it. '
                    ."Use each location's layout (x positions) from its description.\n\n"
                    .'Scenes: '.json_encode($fixed, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)
                );
                $scenes = $result['scenes'];
                if (count($scenes) === $count) {
                    break;
                }
                $this->warn('  got '.count($scenes)." scenes instead of {$count}, retrying");
            }
            if (count($scenes) !== $count) {
                $this->error("  chapter {$n} kept as it was");

                continue;
            }
            $ep['details'] = NewCommand::mergeDetails($ep['details'] ?? [], $result['details'] ?? []);

            foreach ($chapter['scenes'] as $k => &$scene) {
                $new = NewCommand::tidy(['narration' => $scene['narration'], 'kind' => $scene['kind'], 'card' => $scene['card'] ?? null] + $scenes[$k]);
                foreach (self::STAGING as $field) {
                    $scene[$field] = $new[$field];
                }
                if ($scene['kind'] !== 'card' && in_array($new['kind'], ['wide', 'closeup'], true)) {
                    $scene['kind'] = $new['kind'] === 'closeup' && ! $new['focus'] ? 'wide' : $new['kind'];
                }
            }
            unset($scene);
        }
        unset($chapter);

        Episode::save($slug, $ep);
        $this->info("Re-staged episodes/{$slug}/episode.json (narration and voice untouched). Run `boang sets {$slug}` for new details, then `boang sfx {$slug}` for the new sound cues.");

        return self::SUCCESS;
    }
}
