<?php

return [
    'episodes' => env('BOANG_EPISODES', base_path('episodes')),
    'series' => env('BOANG_SERIES', base_path('series')),
    'renderer' => base_path('renderer'),
    // a finished episode's components, shown to the set designer as the house style
    'reference_sets' => env('BOANG_REFERENCE_SETS', base_path('episodes/zombie-outbreak-30-days/components/sets.tsx')),
    // ...and its story details (the objects the narration names, animated by cues), for the detail animator
    'reference_details' => env('BOANG_REFERENCE_DETAILS', base_path('episodes/zombie-outbreak-30-days/components/details.tsx')),
    // earshot (open source) picks sound cues from its bank before falling back to ElevenLabs
    'earshot' => env('EARSHOT_PYTHON', getenv('HOME').'/tools/earshot/.venv/bin/python'),

    'elevenlabs' => [
        'key' => env('ELEVENLABS_API_KEY'),
        'voice' => env('ELEVENLABS_VOICE', 'bfGb7JTLUnZebZRiFYyq'),
        'model' => env('ELEVENLABS_MODEL', 'eleven_v4'),
    ],
];
