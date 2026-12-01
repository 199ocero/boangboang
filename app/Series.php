<?php

namespace App;

/** series/{name}/: bible.md (world rules) + state.json (game-system state carried between episodes). */
class Series
{
    public static function dir(string $name): string
    {
        return config('boang.series').'/'.$name;
    }

    public static function state(string $name): array
    {
        $file = self::dir($name).'/state.json';

        return is_file($file) ? json_decode(file_get_contents($file), true) : ['mc' => [], 'inventory' => [], 'quests' => [], 'episodes' => []];
    }

    public static function context(string $name): string
    {
        $bible = @file_get_contents(self::dir($name).'/bible.md') ?: throw new \RuntimeException("Missing series/{$name}/bible.md");
        $state = json_encode(self::state($name), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE);

        return "# Series bible\n{$bible}\n\n# Game-system state at the start of this episode\n{$state}\n\n"
            .'Continue from the previous episodes listed in the state. Show every change to level, stats, skills, items or quests with a `system` beat '
            .'(op + a short label such as "Level 3", "STR +2", "Skill: Iron Skin", "Quest: Clear Floor 2"; value = the new number when there is one). Never contradict the state.';
    }

    /** Applies an episode's system beats to state.json after a full render. */
    public static function apply(string $name, string $slug, array $episode): array
    {
        $state = self::state($name);
        foreach ($episode['chapters'] as $chapter) {
            foreach ($chapter['scenes'] as $scene) {
                foreach ($scene['beats'] as $beat) {
                    if ($sys = $beat['system'] ?? null) {
                        $state = self::reduce($state, $sys);
                    }
                }
            }
        }
        $state['episodes'] = array_values(array_filter($state['episodes'] ?? [], fn ($e) => $e['slug'] !== $slug));
        $state['episodes'][] = ['slug' => $slug, 'title' => $episode['title'], 'chapters' => array_column($episode['chapters'], 'title')];
        @mkdir(self::dir($name), 0755, true);
        file_put_contents(self::dir($name).'/state.json', json_encode($state, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)."\n");

        return $state;
    }

    public static function reduce(array $state, array $sys): array
    {
        $label = $sys['label'];
        $value = $sys['value'] ?? null;
        $strip = fn (string $prefix) => trim(preg_replace('/^'.$prefix.'\s*:?\s*/i', '', $label));

        switch ($sys['op']) {
            case 'level_up':
                $state['mc']['level'] = $value ?? (($state['mc']['level'] ?? 1) + 1);
                break;
            case 'stat': // "STR +2" or "STR" with value = new total
                if (preg_match('/^([A-Za-z ]+?)\s*([+-]\d+)?$/', $label, $m)) {
                    $stat = strtolower(trim($m[1]));
                    $state['mc']['stats'][$stat] = isset($m[2]) && $m[2] !== ''
                        ? ($state['mc']['stats'][$stat] ?? 0) + (int) $m[2]
                        : ($value ?? ($state['mc']['stats'][$stat] ?? 0));
                }
                break;
            case 'skill_add':
                $state['mc']['skills'][] = $strip('skill');
                $state['mc']['skills'] = array_values(array_unique($state['mc']['skills']));
                break;
            case 'item_add':
                $state['inventory'][] = $strip('item');
                break;
            case 'quest_start':
                $state['quests'][$strip('quest')] = 'active';
                break;
            case 'quest_done':
                $state['quests'][$strip('quest')] = 'done';
                break;
            case 'regress': // back to the start: level and stats reset, skills kept as memories
                $state['mc']['level'] = 1;
                $state['mc']['stats'] = array_map(fn () => 1, $state['mc']['stats'] ?? []);
                $state['mc']['regressions'] = ($state['mc']['regressions'] ?? 0) + 1;
                break;
        }

        return $state;
    }
}
