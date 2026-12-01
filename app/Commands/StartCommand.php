<?php

namespace App\Commands;

use App\Episode;
use Illuminate\Support\Str;
use LaravelZero\Framework\Commands\Command;

use function Laravel\Prompts\select;
use function Laravel\Prompts\text;

class StartCommand extends Command
{
    protected $signature = 'start';

    protected $description = 'Make an episode step by step: asks for topic, series and length, then runs make';

    public function handle(): int
    {
        $premise = text('What is the story about?', placeholder: 'an outbreak starts in 6 days and only you know; you and your little brother in a 9th-floor apartment', required: true);

        $series = array_map('basename', glob(config('boang.series').'/*', GLOB_ONLYDIR) ?: []);
        $series = $series ? select('Series?', ['' => 'None (standalone episode)'] + array_combine($series, $series)) : '';

        $minutes = select('How many minutes?', ['3', '5', '8', '10', '15', '20'], default: '10');

        $slug = text('Episode name (folder in episodes/)', default: Str::slug(Str::words($premise, 4, '')), required: true,
            validate: fn ($v) => match (true) {
                $v !== Str::slug($v) => 'Use lowercase letters, numbers and dashes.',
                is_dir(Episode::dir($v)) => "episodes/{$v} already exists.",
                default => null,
            });

        return $this->call('make', array_filter([
            'slug' => $slug,
            '--premise' => $premise,
            '--series' => $series,
            '--minutes' => $minutes,
        ]));
    }
}
