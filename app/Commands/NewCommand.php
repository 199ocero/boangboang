<?php

namespace App\Commands;

use App\Ai\Agents\OutlineWriter;
use App\Ai\Agents\SceneWriter;
use App\Episode;
use App\Series;
use LaravelZero\Framework\Commands\Command;

class NewCommand extends Command
{
    protected $signature = 'new {slug}
        {--premise= : What the story is about}
        {--series= : Series name (series/{name}/bible.md + state.json)}
        {--minutes=10 : Target length}
        {--chapters=6}
        {--force : Overwrite an existing episode}';

    protected $description = 'Write an episode script with Claude (outline, then scenes per chapter)';

    public function handle(): int
    {
        $slug = $this->argument('slug');
        $premise = $this->option('premise') ?: $this->ask('Premise');
        if (is_file(Episode::dir($slug).'/episode.json') && ! $this->option('force')) {
            $this->error("Episode {$slug} exists. Use --force to overwrite.");

            return self::FAILURE;
        }

        $series = $this->option('series');
        $instructions = file_get_contents(base_path('prompts/writer.md'))
            .($series ? "\n\n".Series::context($series) : '');
        $chapters = (int) $this->option('chapters');
        $words = (int) $this->option('minutes') * 150;
        $perChapter = intdiv($words, $chapters);

        $this->line('Outlining...');
        $outline = (new OutlineWriter($instructions))->prompt(
            "Premise: {$premise}\n\nPlan a {$this->option('minutes')}-minute episode (about {$words} spoken words) in exactly {$chapters} chapters. "
            .'The cast must include "you". Add only the characters the story needs.'
        )->toArray();

        $episode = ['title' => $outline['title'], 'series' => $series, 'cast' => $outline['cast'], 'locations' => $outline['locations'], 'details' => [], 'chapters' => []];
        $plan = json_encode(['title' => $outline['title'], 'cast' => $outline['cast'], 'locations' => $outline['locations'], 'chapters' => $outline['chapters']], JSON_PRETTY_PRINT);
        $story = '';

        foreach ($outline['chapters'] as $i => $chapter) {
            $n = $i + 1;
            $this->line("Writing chapter {$n}/{$chapters}: {$chapter['title']}...");
            $result = (new SceneWriter($instructions, array_column($outline['locations'], 'id')))->prompt(
                "Episode plan:\n{$plan}\n\n"
                .($episode['details'] ? 'Details declared so far (reuse these ids; keep what was fitted or changed in place):'."\n".json_encode($episode['details'], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)."\n\n" : '')
                .($story ? "Narration so far (continue seamlessly, do not repeat):\n{$story}\n\n" : '')
                ."Write chapter {$n} of {$chapters}, \"{$chapter['title']}\": {$chapter['summary']}\n"
                ."Target about {$perChapter} narration words in total across the scenes."
                .($n === $chapters ? ' This is the final chapter.' : '')
                .' Animate every detail the narration names (see "Animate every detail").'
            );
            $episode['details'] = self::mergeDetails($episode['details'], $result['details'] ?? []);
            $scenes = $result['scenes'];

            $scenes = array_map(self::tidy(...), $scenes);
            $episode['chapters'][] = ['title' => $chapter['title'], 'scenes' => $scenes];
            $story .= "\n\n## {$chapter['title']}\n".implode(' ', array_column($scenes, 'narration'));
        }

        Episode::save($slug, $episode);
        $count = str_word_count($story);
        $this->info("Wrote episodes/{$slug}/episode.json: {$count} words, ~".round($count / 150, 1).' min. Next: `boang sets {$slug}` draws its locations and story details.');

        return self::SUCCESS;
    }

    /** Adds newly declared details to the episode's list; an id already declared keeps its first description. */
    public static function mergeDetails(array $known, array $new): array
    {
        $ids = array_column($known, 'id');
        foreach ($new as $d) {
            if (! in_array($d['id'], $ids, true)) {
                $known[] = ['id' => $d['id'], 'description' => $d['description']];
                $ids[] = $d['id'];
            }
        }

        return $known;
    }

    /** Repairs the few things the schema can't express. */
    public static function tidy(array $scene): array
    {
        if ($scene['kind'] === 'card' && empty($scene['card'])) {
            $scene['kind'] = 'wide';
        }
        if ($scene['kind'] !== 'card') {
            $scene['card'] = null;
        }
        $last = max(count(Episode::words($scene['narration'])) - 1, 0);
        foreach ($scene['beats'] as &$beat) {
            $beat['word'] = min(max((int) $beat['word'], 0), $last);
        }

        return $scene;
    }
}
