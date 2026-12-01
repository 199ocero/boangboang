<?php

namespace App\Commands;

use App\Episode;
use Illuminate\Support\Facades\Process;
use LaravelZero\Framework\Commands\Command;

class StudioCommand extends Command
{
    protected $signature = 'studio {slug=demo}';

    protected $description = 'Open the episode in Remotion Studio for a live preview';

    public function handle(): int
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        $dir = Episode::dir($slug);

        // same props as `boang render`; shortcut: props are read once at start, restart after editing episode.json
        $props = tempnam(sys_get_temp_dir(), 'props').'.json';
        file_put_contents($props, json_encode(['slug' => $slug] + $ep, JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE));

        return Process::path(config('boang.renderer'))->forever()
            ->run(['npx', 'remotion', 'studio', 'src/index.ts', "--props=$props", "--public-dir=$dir"], fn ($type, $line) => $this->output->write($line))
            ->successful() ? self::SUCCESS : self::FAILURE;
    }
}
