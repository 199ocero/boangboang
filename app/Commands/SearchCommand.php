<?php

namespace App\Commands;

use App\Episode;
use LaravelZero\Framework\Commands\Command;

use function Laravel\Prompts\search;
use function Laravel\Prompts\select;

class SearchCommand extends Command
{
    protected $signature = 'search {query? : Start the list filtered to this text}';

    protected $description = 'Pick an episode and continue it from the step it stopped at';

    public function handle(): int
    {
        $rows = [];
        foreach (glob(config('boang.episodes').'/*/episode.json') ?: [] as $file) {
            $slug = basename(dirname($file));
            $next = Episode::next($slug);
            $rows[$slug] = sprintf('%s: %s · %s', $slug, Episode::load($slug)['title'] ?? '', $next === 'done' ? 'done' : "next: {$next}");
        }
        if (! $rows) {
            $this->warn('No episodes yet. Run `boang start`.');

            return self::SUCCESS;
        }

        $query = (string) $this->argument('query');
        $filter = fn (string $q) => array_filter($rows, fn ($row) => str_contains(strtolower($row), strtolower($q)));
        $slug = search('Which episode?', fn ($q) => $filter($q === '' ? $query : $q), scroll: 10);

        $next = Episode::next($slug);
        $step = select('Continue from?', [
            'sets' => 'sets (review the script, then draw the sets)',
            'voice' => 'voice',
            'sfx' => 'sound effects',
            'render' => 'render',
            'shorts' => 'shorts (1-3 vertical clips from the finished episode)',
            'studio' => 'open in studio (preview)',
        ], default: $next === 'done' ? 'studio' : $next);

        return $step === 'studio'
            ? $this->call('studio', ['slug' => $slug])
            : $this->call('make', ['slug' => $slug, '--from' => $step]);
    }
}
