<?php

// Merged over vendor/laravel/ai/config/ai.php. Every Claude call uses Opus 5.5.
return [
    'default' => 'anthropic',

    'providers' => [
        'anthropic' => [
            'driver' => 'anthropic',
            'key' => env('ANTHROPIC_API_KEY'),
            'url' => env('ANTHROPIC_URL', 'https://api.anthropic.com/v1'),
            'models' => [
                'text' => [
                    'default' => 'claude-opus-5-5',
                    'cheapest' => 'claude-opus-5-5',
                    'smartest' => 'claude-opus-5-5',
                ],
            ],
        ],
    ],
];
