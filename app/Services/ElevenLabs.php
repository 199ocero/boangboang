<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

/** Direct API calls: the Laravel AI SDK's Audio has no timestamps and no sound effects. */
class ElevenLabs
{
    private const API = 'https://api.elevenlabs.io/v1';

    /** v3 stability 0.0 = "Creative": without it the voice's stored (higher) stability makes v3 ignore emotion tags. */
    public const V3_STABILITY = 0.0;

    /** @return array{audio: string, chars: string[], starts: float[], ends: float[]} */
    public function speech(string $text, string $voice): array
    {
        $model = config('boang.elevenlabs.model');
        $r = $this->http()
            ->post(self::API."/text-to-speech/{$voice}/with-timestamps?output_format=mp3_44100_128", [
                'text' => $text,
                'model_id' => $model,
            ] + (str_starts_with($model, 'eleven_v3') ? ['voice_settings' => ['stability' => self::V3_STABILITY]] : []))
            ->throw()
            ->json();

        return [
            'audio' => base64_decode($r['audio_base64']),
            'chars' => $r['alignment']['characters'],
            'starts' => $r['alignment']['character_start_times_seconds'],
            'ends' => $r['alignment']['character_end_times_seconds'],
        ];
    }

    /** @return string mp3 bytes */
    public function sound(string $prompt): string
    {
        return $this->http()
            ->post(self::API.'/sound-generation?output_format=mp3_44100_128', [
                'text' => $prompt,
                'prompt_influence' => 0.5,
            ])
            ->throw()
            ->body();
    }

    private function http()
    {
        $key = config('boang.elevenlabs.key') ?: throw new \RuntimeException('Set ELEVENLABS_API_KEY in .env');

        return Http::withHeaders(['xi-api-key' => $key])->timeout(300)->retry(2, 2000);
    }
}
