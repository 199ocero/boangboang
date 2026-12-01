# boang

A CLI that makes long-form, narrated 3D story videos with blocky game-style avatars.

- **Laravel Zero** runs the pipeline.
- **Laravel AI SDK** with Claude Opus 5.5 writes the scripts.
- **ElevenLabs** provides the narration and sound effects.
- **Remotion + three.js** animate and render the video.

## Setup
```sh
composer install
(cd renderer && npm install)
cp .env.example .env   # add ANTHROPIC_API_KEY and ELEVENLABS_API_KEY
ln -s "$PWD/boang" ~/.local/bin/boang   # run as `boang` from anywhere (any dir on PATH works)
```

## Make an episode
```sh
boang start   # asks for the topic, series, minutes and episode name, then runs make
# or, all in one line:
boang make six-days --premise="an outbreak starts in 6 days and only you know; you and your little brother in a 9th-floor apartment"
```
That runs four steps, which you can also run one at a time:

| Step | Does |
|---|---|
| `boang new {slug} --premise=… [--series=name] [--minutes=10]` | Claude writes `episodes/{slug}/episode.json`: an outline, then scenes per chapter |
| `boang voice {slug}` | ElevenLabs narration per chapter, with word timings written back (cached by text) |
| `boang sfx {slug}` | ElevenLabs sound effects for every `sfx` cue (cached by prompt) |
| `boang render {slug} [--frames=0-300]` | Remotion renders `out.mp4`; with `--frames`, a short `preview.mp4` |

You can edit `episode.json` between steps. Preview it live with `cd renderer && npm run studio`. The studio shows `episodes/demo`; change the import in `renderer/src/Root.tsx` to preview another episode.

## How it fits together
- `schema/library.json` lists everything the renderer can draw: sets, actions, expressions, props, fx and system ops. The Claude agents (`app/Ai/Agents`) build their structured-output schema from it, and the renderer's zod schema (`renderer/src/schema.ts`) uses the same lists. To add an action, add it to the JSON and add its keyframes in `renderer/src/rig/actions.ts`.
- `prompts/writer.md` holds the story style rules, taken from studying the reference format.
- Beats are tied to narration words (`"word": 7`), so motion, effects and sounds land when that word is spoken.

## Series and game system
Create `series/{name}/bible.md` (world, characters, system rules), then run `boang new ep1 --series={name} …`.
- Scenes can carry `system` beats: level up, stat, skill, item, quest or regress. They appear on screen as status windows.
- After a full render, those beats are applied to `series/{name}/state.json`.
- The next episode's prompt includes the bible and the updated state, so continuity carries over.

## Tests
```sh
boang test                    # PHP: pipeline with faked Claude/ElevenLabs, series reducer
(cd renderer && npm run check)    # tsc + validate every episode.json against the schema
```
