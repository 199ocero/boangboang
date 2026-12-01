<?php

namespace App\Ai\Agents;

use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Attributes\MaxTokens;
use Laravel\Ai\Attributes\Provider;
use Laravel\Ai\Attributes\Timeout;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasStructuredOutput;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Promptable;

/** Writes an episode's own set components (episodes/{slug}/components/sets.tsx) on the shared theme kit. */
#[Provider(Lab::Anthropic)]
#[MaxTokens(48000)]
#[Timeout(1200)]
class SetDesigner implements Agent, HasStructuredOutput
{
    use Promptable;

    public function __construct(private string $instructions) {}

    public function instructions(): string
    {
        return $this->instructions;
    }

    public function schema(JsonSchema $schema): array
    {
        return [
            'code' => $schema->string()->description('the complete sets.tsx file')->required(),
        ];
    }
}
