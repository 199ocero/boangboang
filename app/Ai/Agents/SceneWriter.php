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

    /** @param string[] $sets the episode's own location ids (its components define them) */
    public function __construct(private string $instructions, private array $sets) {}

    /** What a prop `kind` may be: a library prop or one of the episode's details. */
    private static function propHelp(array $lib): string
    {
        return 'a library prop ('.implode(', ', $lib['props']).') or the id of one of the episode\'s details (declared in `details`)';
    }

    public function instructions(): string
    {
        return $this->instructions;
    }

    public function schema(JsonSchema $schema): array
    {
        $lib = Episode::library();
        $enum = fn (string $key) => $schema->string()->enum($lib[$key]);

        return [
            'details' => $schema->array()->items($schema->object(fn ($d) => [
                'id' => $d->string()->description('snake_case, used as a prop kind / hold / focus')->required(),
                'description' => $d->string()->description('what it looks like, where it sits (set, actor x, height), what each cue animates and its finished state')->required(),
            ])->withoutAdditionalProperties())->description('every detail these scenes use that is not already declared in the episode plan')->required(),
            'scenes' => $schema->array()->items($schema->object(fn ($s) => [
                'narration' => $s->string()->description('1-2 short sentences, 8-16 words')->required(),
                'tone' => $enum('tones')->description('how the narrator delivers this line; null = plain storytelling')->nullable()->required(),
                'kind' => $enum('kinds')->required(),
                'set' => $s->string()->enum($this->sets)->description("one of the episode's locations")->required(),
                'camera' => $enum('camera_moves')->required(),
                'focus' => $s->string()->description('closeups: an actor id (their face), or a detail id among this scene\'s props for an insert shot of that object; null otherwise')->nullable()->required(),
                'actors' => $s->array()->items($s->object(fn ($a) => [
                    'id' => $a->string()->description('cast id')->required(),
                    'x' => $a->number()->description('-6 (left) to 6 (right)')->required(),
                    'facing' => $a->integer()->enum([1, -1])->description('1 faces right, -1 faces left')->required(),
                    'action' => $enum('actions')->required(),
                    'expression' => $enum('expressions')->required(),
                    'hold' => $a->string()->description('a detail id they start holding in their hand (phone, keys, capsule); null for empty hands')->nullable()->required(),
                ])->withoutAdditionalProperties())->required(),
                'props' => $s->array()->items($s->object(fn ($p) => [
                    'kind' => $p->string()->description(self::propHelp($lib))->required(),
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
                    'sfx_dur' => $b->number()->description('seconds: cut the sound there, for a short action (one drill burst = 0.7); null plays it whole')->nullable()->required(),
                    'prop' => $b->string()->description('a detail id among this scene\'s props: its next animation step starts on this word')->nullable()->required(),
                    'hold' => $b->string()->description('the actor now holds this detail ("none" = empty hands)')->nullable()->required(),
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
