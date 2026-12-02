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

/** Picks an episode's 1-3 YouTube Shorts (episode.json `shorts`) from its voiced scenes. */
#[Provider(Lab::Anthropic)]
#[MaxTokens(4000)]
#[Timeout(300)]
class ShortsPicker implements Agent, HasStructuredOutput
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
            'shorts' => $schema->array()->items($schema->object(fn ($s) => [
                'title' => $s->string()->description('the Short\'s upload title, under 70 characters, ending with one hashtag')->required(),
                'hook' => $s->string()->description('2-5 words shown huge at the top for the first 3 seconds')->required(),
                'clips' => $s->array()->items($s->object(fn ($c) => [
                    'chapter' => $c->integer()->description('chapter index, as listed')->required(),
                    'from' => $c->integer()->description('first scene index, as listed')->required(),
                    'to' => $c->integer()->description('last scene index (inclusive)')->required(),
                    'bridge' => $c->string()->description('the time-skip typed on black before this clip when the story jumps in time or place, e.g. "TWO DAYS LATER"; empty when it follows on, and for the first clip')->required(),
                ])->withoutAdditionalProperties())->description('2-5 runs of consecutive scenes in story order: a complete story with a start, middle and end')->required(),
            ])->withoutAdditionalProperties())->description('1-3 shorts, each a different moment')->required(),
        ];
    }
}
