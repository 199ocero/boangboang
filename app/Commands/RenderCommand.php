<?php

namespace App\Commands;

use App\Episode;
use App\Series;
use Illuminate\Support\Facades\Process;
use LaravelZero\Framework\Commands\Command;

class RenderCommand extends Command
{
    protected $signature = 'render {slug} {--frames= : Render only a range, e.g. 0-300 (preview)}';

    protected $description = 'Render the episode to MP4 with Remotion';

    public function handle(): int
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        $dir = Episode::dir($slug);
        $frames = $this->option('frames');
        $out = $frames ? "$dir/preview.mp4" : "$dir/out.mp4";
        $stream = fn ($type, $line) => $this->output->write($line);
        $renderer = Process::path(config('boang.renderer'))->forever();

        if (! $renderer->run(['node', '--experimental-strip-types', 'src/validate.ts'], $stream)->successful()) {
            $this->error('episode.json does not match the renderer schema.');

            return self::FAILURE;
        }

        $cmd = ['npx', 'remotion', 'render', 'src/index.ts', 'Episode', $out, "--props=$dir/episode.json", "--public-dir=$dir", '--gl=angle', '--crf=14']; // high-bitrate master: YouTube re-encodes, low CRF avoids blocky motion
        if ($frames) {
            $cmd[] = "--frames=$frames";
        }
        if (! $renderer->run($cmd, $stream)->successful()) {
            return self::FAILURE;
        }

        if ($ep['series'] && ! $frames) {
            $state = Series::apply($ep['series'], $slug, $ep);
            $this->line('Series state updated: level '.($state['mc']['level'] ?? '?'));
        }
        $this->info("Rendered $out");

        return self::SUCCESS;
    }
}
