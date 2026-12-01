<?php

namespace App\Commands;

use App\Episode;
use App\Services\ElevenLabs;
use LaravelZero\Framework\Commands\Command;
use RuntimeException;

class VoiceCommand extends Command
{
    protected $signature = 'voice {slug} {--voice= : ElevenLabs voice id (default from .env)} {--chapter= : Only re-voice this chapter (1-based); the others keep their audio and timings}';

    protected $description = 'Narrate each chapter with ElevenLabs and write word timings into the episode';

    public function handle(ElevenLabs $eleven): void
    {
        $slug = $this->argument('slug');
        $ep = Episode::load($slug);
        $voice = $this->option('voice') ?: ($ep['voice'] ?? config('boang.elevenlabs.voice'));
        $dir = Episode::dir($slug);
        @mkdir("$dir/audio", 0755, true);

        $only = $this->option('chapter');
        foreach ($ep['chapters'] as $c => &$chapter) {
            if ($only && (int) $only !== $c + 1) {
                continue;
            }
            // Older models read "[whispers]" aloud, so tags only go to v3 and later.
            $tags = (bool) preg_match('/^eleven_v[3-9]/', config('boang.elevenlabs.model'));
            $text = implode(' ', array_map(
                fn ($s) => ($tags && ! empty($s['tone']) ? "[{$s['tone']}] " : '').trim($s['narration']),
                $chapter['scenes'],
            ));
            // Cached by content: editing one chapter only re-voices that chapter.
            $name = sprintf('audio/ch%02d-%s', $c + 1, substr(md5($voice.config('boang.elevenlabs.model').ElevenLabs::V3_STABILITY.$text), 0, 10));

            if (is_file("$dir/$name.json")) {
                $tts = json_decode(file_get_contents("$dir/$name.json"), true);
                $this->line("  chapter ".($c + 1).": cached");
            } else {
                $this->line("  chapter ".($c + 1).': voicing '.strlen($text).' chars...');
                $tts = $eleven->speech($text, $voice);
                file_put_contents("$dir/$name.mp3", $tts['audio']);
                unset($tts['audio']);
                file_put_contents("$dir/$name.json", json_encode($tts));
            }

            $starts = self::wordStarts($tts['chars'], $tts['starts']);
            $i = 0;
            foreach ($chapter['scenes'] as $s => &$scene) {
                $n = count(Episode::words($scene['narration']));
                $scene['words'] = array_slice($starts, $i, $n);
                if (count($scene['words']) !== $n) {
                    throw new RuntimeException("Word timing mismatch in chapter ".($c + 1).", scene ".($s + 1));
                }
                // cut slightly before the first word lands
                $scene['start'] = $s === 0 ? 0.0 : max(0.0, $scene['words'][0] - 0.15);
                $i += $n;
            }
            unset($scene);
            $chapter['audio'] = "$name.mp3";
            $chapter['duration'] = (float) end($tts['ends']);
        }
        unset($chapter);

        $ep['voice'] = $voice;
        Episode::save($slug, $ep);
        $this->info('Voiced '.count($ep['chapters']).' chapters.');
    }

    /** Start time of each whitespace-separated word, from ElevenLabs character alignment. Audio tags like "[whispers]" are skipped. */
    public static function wordStarts(array $chars, array $times): array
    {
        $words = [];
        $prev = ' ';
        foreach ($chars as $i => $ch) {
            if (! ctype_space($ch)) {
                if (ctype_space($prev)) {
                    $words[] = ['t' => (float) $times[$i], 'w' => ''];
                }
                $words[array_key_last($words)]['w'] .= $ch;
            }
            $prev = $ch;
        }

        return array_values(array_map(
            fn ($w) => $w['t'],
            array_filter($words, fn ($w) => ! preg_match('/^\[\w+\]$/', $w['w'])),
        ));
    }
}
