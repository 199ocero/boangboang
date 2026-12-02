<?php

namespace App;

use RuntimeException;

/** episodes/{slug}/episode.json — the contract shared with the renderer (renderer/src/schema.ts). */
class Episode
{
    public static function dir(string $slug): string
    {
        return config('boang.episodes').'/'.$slug;
    }

    public static function load(string $slug): array
    {
        $file = self::dir($slug).'/episode.json';
        if (! is_file($file)) {
            throw new RuntimeException("No episode at {$file}. Run `boang new {$slug}` first.");
        }

        return json_decode(file_get_contents($file), true, flags: JSON_THROW_ON_ERROR);
    }

    /** The pipeline step this episode is waiting on, read from what earlier steps left on disk: sets|voice|sfx|render|shorts|done. */
    public static function next(string $slug): string
    {
        $dir = self::dir($slug);
        $ep = self::load($slug);
        $chapters = $ep['chapters'] ?? [];
        $beats = array_merge(...array_map(fn ($s) => $s['beats'] ?? [], array_merge([], ...array_column($chapters, 'scenes'))));

        return match (true) {
            ! is_file("$dir/components/sets.tsx") => 'sets',
            ! $chapters || array_filter($chapters, fn ($c) => empty($c['audio']) || ! is_file("$dir/{$c['audio']}")) => 'voice',
            (bool) array_filter($beats, fn ($b) => ! empty($b['sfx']) && empty($b['sfx_file'])) => 'sfx',
            ! is_file("$dir/out.mp4") || filemtime("$dir/out.mp4") < filemtime("$dir/episode.json") => 'render',
            ! glob("$dir/shorts/*.mp4") => 'shorts',
            default => 'done',
        };
    }

    public static function save(string $slug, array $episode): void
    {
        @mkdir(self::dir($slug), 0755, true);
        file_put_contents(
            self::dir($slug).'/episode.json',
            json_encode($episode, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRESERVE_ZERO_FRACTION)."\n",
        );
    }

    /** Same rule as wordsOf() in renderer/src/timeline.ts — beat indices depend on it. */
    public static function words(string $text): array
    {
        return preg_split('/\s+/', trim($text), -1, PREG_SPLIT_NO_EMPTY);
    }

    public static function library(): array
    {
        return json_decode(file_get_contents(base_path('schema/library.json')), true, flags: JSON_THROW_ON_ERROR);
    }
}
