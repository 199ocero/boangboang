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
boang search [text]   # lists episodes with the step each is on; pick one to continue from there (or open it in studio)
# or, all in one line:
boang make six-days --premise="an outbreak starts in 6 days and only you know; you and your little brother in a 9th-floor apartment"
```
That runs these steps, which you can also run one at a time:

| Step | Does |
|---|---|
| `boang new {slug} --premise=… [--series=name] [--minutes=10]` | Claude writes `episodes/{slug}/episode.json`: an outline with the story's own locations, then scenes per chapter |
| `boang sets {slug} [--force] [--only=sets\|details]` | Claude draws the episode's own sets (`components/sets.tsx`, `prompts/sets.md`) and its story details (`components/details.tsx`, `prompts/details.md`: every object the narration names, animated by the beats that cue it), on the shared theme kit, type-checked |
| `boang stage {slug} [--chapter=N]` | Re-stages an episode (locations, acting, camera, props, sound cues) without touching its narration or voice |
| `boang voice {slug}` | ElevenLabs narration per chapter, with word timings written back (cached by text) |
| `boang sfx {slug} [--no-earshot]` | Sound for every `sfx` cue: the open-source earshot bank when it truly matches (z ≥ 2.5), ElevenLabs otherwise (cached by prompt) |
| `boang render {slug} [--frames=0-300]` | Remotion renders `out.mp4`; with `--frames`, a short `preview.mp4` |
| `boang shorts {slug} [--pick] [--only=N]` | 1-3 YouTube Shorts from the finished episode (`shorts/N.mp4`, 1080x1920, -14 LUFS). Claude picks the climaxes into episode.json `shorts` (each a complete little story with a start, middle and end, built from runs of the episode's own scenes, with a typed time-skip like "TWO DAYS LATER" wherever it jumps in time; 60-100 s, plus a hook and a title) unless they're already there; each is re-drawn natively for 9:16 (the camera frames who is acting, closeups tighten, captions and cards move into the Shorts safe area), not cropped. Only the episode's existing narration, sfx and music; it ends on a "full story on my channel" card with the thumbnail. On upload, set the Short's **Related video** to the episode: that is the link the card points to |

You can edit `episode.json` between steps. Preview it live with `boang studio {slug}` (opens Remotion Studio on that episode; restart it after editing `episode.json`).

**Thumbnail.** `boang render` also writes `thumbnail.jpg` (1280x720) from episode.json `thumbnail` (`title`, `sub`). Draw it as poster art in `episodes/{slug}/components/thumbnail.tsx` (export `THUMBNAIL`, see the zombie episode): one huge threat looking at the viewer, one big scared face, red against cold blue, 2-3 huge words and an arrow. Without that file it falls back to a staged scene (`thumbnail.scene` + `camera`), which reads far weaker at feed size.

**Score.** Each chapter can carry `"music": {"file": "music/<track>.mp3", "gain": 0.8, "trim": 12, "title": "..."}`: one licensed track looped under that chapter (`renderer/src/ui/Music.tsx`). It swells on the chapter card, sits about 14 dB under the narration, lifts slightly in pauses, and fades into the next chapter. `gain` normalises the track to about -16 LUFS; `trim` skips seconds of its intro. Only use tracks whose licence allows it (CC0 / CC BY) and list them in the episode's `CREDITS.md` (CC BY credits go in the video description).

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
