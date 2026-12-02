<?php

namespace App\Commands;

use App\Episode;
use LaravelZero\Framework\Commands\Command;

class MakeCommand extends Command
{
    protected $signature = 'make {slug}
        {--premise= : What the story is about (needed unless the episode exists)}
        {--series=}
        {--minutes=10}
        {--yes : Do not pause to review the script}
        {--from=sets : Start at this step (sets, voice, sfx, render or shorts)}';

    protected $description = 'new → sets → voice → sfx → render → shorts';

    public function handle(): int
    {
        $slug = $this->argument('slug');
        if (! is_file(Episode::dir($slug).'/episode.json')) {
            $ok = $this->call('new', array_filter([
                'slug' => $slug,
                '--premise' => $this->option('premise'),
                '--series' => $this->option('series'),
                '--minutes' => $this->option('minutes'),
            ]));
            if ($ok !== self::SUCCESS) {
                return $ok;
            }
        }

        $steps = ['sets', 'voice', 'sfx', 'render', 'shorts'];
        $from = array_search($this->option('from'), $steps, true);
        if ($from === false) {
            $this->error('--from must be one of: '.implode(', ', $steps));

            return self::FAILURE;
        }

        // the script review only makes sense before the first step after `new`
        if ($from === 0 && ! $this->option('yes') && ! $this->confirm("Review episodes/{$slug}/episode.json now if you like. Continue to voice, sfx and render?", true)) {
            return self::SUCCESS;
        }

        foreach (array_slice($steps, $from) as $step) {
            if ($this->call($step, ['slug' => $slug]) !== self::SUCCESS) {
                return self::FAILURE;
            }
        }

        return self::SUCCESS;
    }
}
