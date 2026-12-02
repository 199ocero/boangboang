<?php

use App\Ai\Agents\OutlineWriter;
use App\Ai\Agents\SceneWriter;
use App\Episode;
use Illuminate\Support\Facades\Http;

beforeEach(function () {
    $this->dir = sys_get_temp_dir().'/boang-test-'.uniqid();
    config(['boang.episodes' => $this->dir, 'boang.elevenlabs.key' => 'test-key']);
});

afterEach(fn () => exec('rm -rf '.escapeshellarg($this->dir)));

function scene(string $narration, array $beats = []): array
{
    return ['narration' => $narration, 'kind' => 'wide', 'set' => 'street', 'camera' => 'static', 'focus' => null,
        'actors' => [], 'props' => [], 'card' => null, 'beats' => $beats];
}

/** ElevenLabs alignment: character i starts at i * 0.1s. */
function fakeSpeech(string $text): array
{
    $chars = mb_str_split($text);

    return ['audio_base64' => base64_encode('mp3'), 'alignment' => [
        'characters' => $chars,
        'character_start_times_seconds' => array_map(fn ($i) => $i * 0.1, array_keys($chars)),
        'character_end_times_seconds' => array_map(fn ($i) => $i * 0.1 + 0.1, array_keys($chars)),
    ]];
}

it('writes word timings from ElevenLabs alignment and caches by text', function () {
    Episode::save('ep', ['title' => 't', 'series' => null, 'cast' => [], 'chapters' => [
        ['title' => 'One', 'scenes' => [scene('Doors open.'), scene('He  walks in.')]],
    ]]);
    Http::fake(fn ($req) => Http::response(fakeSpeech($req['text'])));

    $this->artisan('voice ep')->assertSuccessful();
    $this->artisan('voice ep')->assertSuccessful();

    Http::assertSentCount(1); // second run is cached
    Http::assertSent(fn ($req) => $req['text'] === 'Doors open. He  walks in.' && $req->hasHeader('xi-api-key', 'test-key'));
    $ch = Episode::load('ep')['chapters'][0];
    // "Doors open. He  walks in." -> words start at chars 0, 6, 12, 16, 22
    expect($ch['scenes'][0]['words'])->toEqualWithDelta([0.0, 0.6], 1e-9)
        ->and($ch['scenes'][1]['words'])->toEqualWithDelta([1.2, 1.6, 2.2], 1e-9)
        ->and($ch['scenes'][1]['start'])->toEqualWithDelta(1.05, 1e-9)
        ->and($ch['duration'])->toEqualWithDelta(2.5, 1e-9)
        ->and(is_file($this->dir.'/ep/'.$ch['audio']))->toBeTrue();
});

it('voices tones as v3 audio tags without counting them as words', function () {
    config(['boang.elevenlabs.model' => 'eleven_v3']);
    Episode::save('ep', ['title' => 't', 'series' => null, 'cast' => [], 'chapters' => [
        ['title' => 'One', 'scenes' => [['tone' => 'whispers'] + scene('Do not open.'), scene('He knocks.')]],
    ]]);
    Http::fake(fn ($req) => Http::response(fakeSpeech($req['text'])));

    $this->artisan('voice ep')->assertSuccessful();

    Http::assertSent(fn ($req) => $req['text'] === '[whispers] Do not open. He knocks.');
    // "[whispers] Do not open. He knocks." -> words start at chars 11, 14, 18, 24, 27
    $ch = Episode::load('ep')['chapters'][0];
    expect($ch['scenes'][0]['words'])->toEqualWithDelta([1.1, 1.4, 1.8], 1e-9)
        ->and($ch['scenes'][1]['words'])->toEqualWithDelta([2.4, 2.7], 1e-9);
});

it('leaves tones out for models that would read the tags aloud', function () {
    config(['boang.elevenlabs.model' => 'eleven_multilingual_v2']);
    Episode::save('ep', ['title' => 't', 'series' => null, 'cast' => [], 'chapters' => [
        ['title' => 'One', 'scenes' => [['tone' => 'whispers'] + scene('Do not open.')]],
    ]]);
    Http::fake(fn ($req) => Http::response(fakeSpeech($req['text'])));

    $this->artisan('voice ep')->assertSuccessful();

    Http::assertSent(fn ($req) => $req['text'] === 'Do not open.');
});

it('generates each sound effect once and links the file', function () {
    $beat = fn ($sfx) => ['word' => 0, 'sfx' => $sfx];
    Episode::save('ep', ['title' => 't', 'series' => null, 'cast' => [], 'chapters' => [
        ['title' => 'One', 'scenes' => [scene('A b.', [$beat('door slam')]), scene('C d.', [$beat('Door slam'), ['word' => 1]])]],
    ]]);
    Http::fake(['api.elevenlabs.io/v1/sound-generation*' => Http::response('mp3bytes')]);

    $this->artisan('sfx ep')->expectsOutputToContain('1 new')->assertSuccessful();
    $this->artisan('sfx ep')->expectsOutputToContain('0 new')->assertSuccessful();

    Http::assertSentCount(1);
    $scenes = Episode::load('ep')['chapters'][0]['scenes'];
    expect($scenes[0]['beats'][0]['sfx_file'])->toBe($scenes[1]['beats'][0]['sfx_file'])
        ->and($scenes[1]['beats'][1])->not->toHaveKey('sfx_file')
        ->and(file_get_contents($this->dir.'/ep/'.$scenes[0]['beats'][0]['sfx_file']))->toBe('mp3bytes');
});

it('writes an episode from the outline and per-chapter scene agents', function () {
    OutlineWriter::fake([[
        'title' => 'Thirty Nights',
        'cast' => [['id' => 'you', 'name' => 'You', 'hat' => 'cap', 'color' => '#c9573f', 'skin' => 'normal']],
        'chapters' => [['title' => 'Night', 'summary' => 's1'], ['title' => 'Day', 'summary' => 's2']],
    ]])->preventStrayPrompts();
    SceneWriter::fake([
        ['scenes' => [scene('It is late.', [['word' => 99]]), ['kind' => 'card'] + scene('Problem one.')]],
        ['scenes' => [scene('Morning comes.')]],
    ])->preventStrayPrompts();

    $this->artisan('new ep --premise=test --chapters=2 --minutes=1')->assertSuccessful();

    SceneWriter::assertPromptedTimes(2);
    SceneWriter::assertPrompted(fn ($p) => str_contains($p->prompt, 'It is late. Problem one.') && str_contains($p->prompt, 'final chapter'));
    $ep = Episode::load('ep');
    expect($ep['title'])->toBe('Thirty Nights')
        ->and(array_column($ep['chapters'], 'title'))->toBe(['Night', 'Day'])
        ->and($ep['chapters'][0]['scenes'][0]['beats'][0]['word'])->toBe(2) // clamped to last word
        ->and($ep['chapters'][0]['scenes'][1]['kind'])->toBe('wide'); // card without a card body
});

it('asks for topic, series and length, then writes the episode', function () {
    app()['env'] = 'testing'; // lets Laravel Prompts take expectsQuestion answers
    config(['boang.series' => $this->dir.'/series']);
    mkdir($this->dir.'/series/demo-series', recursive: true);
    file_put_contents($this->dir.'/series/demo-series/bible.md', 'Bible.');
    OutlineWriter::fake([['title' => 'T', 'cast' => [], 'chapters' => [['title' => 'One', 'summary' => 's']]]])->preventStrayPrompts();
    SceneWriter::fake([['scenes' => [scene('Hi.')]]])->preventStrayPrompts();

    $this->artisan('start')
        ->expectsQuestion('What is the story about?', 'Locked in a supermarket at night')
        ->expectsQuestion('Series?', 'demo-series')
        ->expectsQuestion('How many minutes?', '3')
        ->expectsQuestion('Episode name (folder in episodes/)', 'locked-in')
        ->expectsConfirmation('Review episodes/locked-in/episode.json now if you like. Continue to voice, sfx and render?', 'no')
        ->assertSuccessful();

    OutlineWriter::assertPrompted(fn ($p) => str_contains($p->prompt, 'Locked in a supermarket') && str_contains($p->prompt, '3-minute'));
    expect(Episode::load('locked-in')['series'])->toBe('demo-series');
});

it('reads the next pipeline step from what is on disk', function () {
    $ep = ['title' => 't', 'series' => null, 'cast' => [], 'chapters' => [
        ['title' => 'One', 'scenes' => [scene('Doors open.', [['word' => 0, 'sfx' => 'door creak']])]],
    ]];
    $dir = $this->dir.'/ep';
    Episode::save('ep', $ep);
    expect(Episode::next('ep'))->toBe('sets');

    mkdir("$dir/components");
    touch("$dir/components/sets.tsx");
    expect(Episode::next('ep'))->toBe('voice');

    mkdir("$dir/audio");
    touch("$dir/audio/ch01.mp3");
    $ep['chapters'][0]['audio'] = 'audio/ch01.mp3';
    Episode::save('ep', $ep);
    expect(Episode::next('ep'))->toBe('sfx');

    $ep['chapters'][0]['scenes'][0]['beats'][0]['sfx_file'] = 'sfx/x.wav';
    Episode::save('ep', $ep);
    expect(Episode::next('ep'))->toBe('render');

    touch("$dir/out.mp4", time() + 5);
    expect(Episode::next('ep'))->toBe('shorts');

    mkdir("$dir/shorts");
    touch("$dir/shorts/1.mp4");
    expect(Episode::next('ep'))->toBe('done');

    $this->artisan('make ep --from=nope')->assertFailed();
});

it('rejects shorts that point at missing scenes or run too long', function () {
    $ch = fn (int $n, float $sec) => ['title' => 'c', 'duration' => $n * $sec, 'scenes' => array_map(fn ($i) => ['start' => $i * $sec] + scene('Line.'), range(0, $n - 1))];
    $ep = ['chapters' => [$ch(20, 5.0)]]; // twenty 5 s scenes
    $ep['chapters'][] = $ch(20, 5.0);
    $ok = ['title' => 'T #x', 'hook' => 'She knows', 'clips' => [['chapter' => 0, 'from' => 2, 'to' => 9], ['chapter' => 1, 'from' => 0, 'to' => 3, 'bridge' => 'DAYS LATER']]]; // 40 + 20 s

    expect(App\Commands\ShortsCommand::problems($ep, [$ok]))->toBe([])
        ->and(App\Commands\ShortsCommand::problems($ep, [['clips' => [['chapter' => 0, 'from' => 18, 'to' => 22]]] + $ok]))->toContain('Short 1: chapter 0 has no scenes 18..22.')
        ->and(App\Commands\ShortsCommand::problems($ep, [['clips' => [['chapter' => 0, 'from' => 0, 'to' => 4]]] + $ok])[0])->toContain('runs 25s')
        ->and(App\Commands\ShortsCommand::problems($ep, [['clips' => [['chapter' => 2, 'from' => 0, 'to' => 0]]] + $ok]))->toContain('Short 1: chapter 2 has no scenes 0..0.')
        ->and(App\Commands\ShortsCommand::problems($ep, [['clips' => [$ok['clips'][0], ['bridge' => ''] + $ok['clips'][1]]] + $ok])[0])->toContain('without a `bridge`')
        ->and(App\Commands\ShortsCommand::problems($ep, [['clips' => [$ok['clips'][1], $ok['clips'][0]]] + $ok])[0])->toContain('story order')
        ->and(App\Commands\ShortsCommand::problems($ep, []))->toBe(['Pick 1-3 shorts.']);
});
