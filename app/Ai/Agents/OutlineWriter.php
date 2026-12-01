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

/** Pass 1: title, cast and chapter plan. */
#[Provider(Lab::Anthropic)]
#[MaxTokens(8000)]
#[Timeout(300)]
class OutlineWriter implements Agent, HasStructuredOutput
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

        return [
            'title' => $schema->string()->description('YouTube title in the survival format: a disaster, a deadline and "only YOU know" (e.g. "The Flood Hits In 4 Days And Only YOU Know"), under 70 characters')->required(),
            'cast' => $schema->array()->items($schema->object(fn ($s) => [
                'id' => $s->string()->description('short lowercase id; the viewer is always "you"')->required(),
                'name' => $s->string()->required(),
                'hat' => $s->string()->enum($lib['hats'])->required(),
                'color' => $s->string()->description('hex colour of the glowing stick figure; "you" is white #f2f2f2, others bold and distinct, e.g. #e04848')->required(),
                'skin' => $s->string()->enum($lib['skins'])->required(),
            ])->withoutAdditionalProperties())->required(),
            'chapters' => $schema->array()->items($schema->object(fn ($s) => [
                'title' => $s->string()->description('2-3 word chapter title')->required(),
                'summary' => $s->string()->description('what happens, the problem faced, how it ends')->required(),
            ])->withoutAdditionalProperties())->required(),
        ];
    }
}
