<?php

return [
    'episodes' => env('BOANG_EPISODES', base_path('episodes')),
    'series' => env('BOANG_SERIES', base_path('series')),
    'renderer' => base_path('renderer'),

    'elevenlabs' => [
        'key' => env('ELEVENLABS_API_KEY'),
        'voice' => env('ELEVENLABS_VOICE', 'bfGb7JTLUnZebZRiFYyq'),
        'model' => env('ELEVENLABS_MODEL', 'eleven_v3'),
    ],
];
