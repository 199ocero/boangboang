<?php

namespace App\Ai\Agents;

use App\Episode;
use Illuminate\Contracts\JsonSchema\JsonSchema;
use Laravel\Ai\Attributes\MaxTokens;
use Laravel\Ai\Attributes\Provider;
use Laravel\Ai\Attributes\Timeout;
use Laravel\Ai\Contracts\Agent;
use Laravel\Ai\Contracts\HasStructuredOutput;
use Laravel\Ai\Enums\Lab;
use Laravel\Ai\Promptable;

/**
 * Pass 2: one chapter → scenes. The schema is built from schema/library.json so Claude can only
 * use what the renderer draws; it mirrors Scene in renderer/src/schema.ts.
 */
#[Provider(Lab::Anthropic)]
#[MaxTokens(32000)]
#[Timeout(900)]
class SceneWriter implements Agent, HasStructuredOutput
{
    use Promptable;

    public function __construct(private string $instructions) {}

    public function instructions(): string
    {
        return $this->instructions;
    }

    public function schema(JsonSchema $schema): array
    {
        $lib = Episode::library();
        $enum = fn (string $key) => $schema->string()->enum($lib[$key]);

        return [
            'scenes' => $schema->array()->items($schema->object(fn ($s) => [
                'narration' => $s->string()->description('1-2 short sentences, 8-16 words')->required(),
                'tone' => $enum('tones')->description('how the narrator delivers this line; null = plain storytelling')->nullable()->required(),
                'kind' => $enum('kinds')->required(),
                'set' => $enum('sets')->required(),
                'camera' => $enum('camera_moves')->required(),
                'focus' => $s->string()->description('actor id the closeup frames; null otherwise')->nullable()->required(),
                'actors' => $s->array()->items($s->object(fn ($a) => [
                    'id' => $a->string()->description('cast id')->required(),
                    'x' => $a->number()->description('-6 (left) to 6 (right)')->required(),
                    'facing' => $a->integer()->enum([1, -1])->description('1 faces right, -1 faces left')->required(),
                    'action' => $enum('actions')->required(),
                    'expression' => $enum('expressions')->required(),
                ])->withoutAdditionalProperties())->required(),
                'props' => $s->array()->items($s->object(fn ($p) => [
                    'kind' => $enum('props')->required(),
                    'x' => $p->number()->required(),
                ])->withoutAdditionalProperties())->required(),
                'card' => $s->object(fn ($c) => [
                    'style' => $enum('card_styles')->required(),
                    'kicker' => $c->string()->required(),
                    'heading' => $c->string()->required(),
                    'body' => $c->string()->required(),
                ])->withoutAdditionalProperties()->nullable()->required(),
                'beats' => $s->array()->items($s->object(fn ($b) => [
                    'word' => $b->integer()->description('0-based index of the narration word this beat lands on')->required(),
                    'actor' => $b->string()->nullable()->required(),
                    'action' => $enum('actions')->nullable()->required(),
                    'expression' => $enum('expressions')->nullable()->required(),
                    'x' => $b->number()->description('walk/run the actor to this x')->nullable()->required(),
                    'fx' => $enum('fx')->nullable()->required(),
                    'sfx' => $b->string()->description('short concrete sound description, no music')->nullable()->required(),
                    'system' => $b->object(fn ($y) => [
                        'op' => $enum('system_ops')->required(),
                        'label' => $y->string()->required(),
                        'value' => $y->number()->nullable()->required(),
                    ])->withoutAdditionalProperties()->nullable()->required(),
                ])->withoutAdditionalProperties())->required(),
            ])->withoutAdditionalProperties())->required(),
        ];
    }
}
