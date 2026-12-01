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
            'title' => $schema->string()->description('YouTube title in the format "<Disaster>: <N> Days Locked Inside a <Place>", the place being the hook (e.g. "Zombie Outbreak: 30 Days Locked Inside a Hospital"), under 70 characters')->required(),
            'cast' => $schema->array()->items($schema->object(fn ($s) => [
                'id' => $s->string()->description('short lowercase id; the viewer is always "you"')->required(),
                'name' => $s->string()->required(),
                'hat' => $s->string()->enum($lib['hats'])->required(),
                'color' => $s->string()->description('hex colour of the character top (hoodie, jacket or tee); "you" is white #f2f2f2, others bold and distinct, e.g. #e04848')->required(),
                'skin' => $s->string()->enum($lib['skins'])->required(),
                'size' => $s->number()->description('1 for an adult; a child is about 0.78 (a ten-year-old is drawn smaller)')->required(),
                'hair' => $s->string()->enum($lib['hairs'])->description('long or bun for a woman or girl, messy or buzz for a man or boy')->required(),
                'outfit' => $s->string()->enum($lib['outfits'])->description('what their job or situation puts them in: lab_coat (doctor, scientist), scrubs (nurse, porter on shift), gown (patient); else hoodie, jacket or tee')->required(),
            ])->withoutAdditionalProperties())->required(),
            'locations' => $schema->array()->items($schema->object(fn ($s) => [
                'id' => $s->string()->description('snake_case id, e.g. ward_3')->required(),
                'name' => $s->string()->description('on-screen lower-third, "Place · detail", e.g. "Ward 3 · St. Aldric\'s"')->required(),
                'description' => $s->string()->description('what the set designer draws: the place, its light sources, and where key objects stand in actor x (-7 left .. 7 right), e.g. "fire doors at x -4"')->required(),
            ])->withoutAdditionalProperties())->description("4-8 places the story happens in; the episode gets its own sets drawn for them")->required(),
            'chapters' => $schema->array()->items($schema->object(fn ($s) => [
                'title' => $s->string()->description('2-3 word chapter title')->required(),
                'summary' => $s->string()->description('what happens, the problem faced, how it ends')->required(),
            ])->withoutAdditionalProperties())->required(),
        ];
    }
}
