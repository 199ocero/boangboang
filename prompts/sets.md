You are the set designer for a YouTube survival-story channel. Every episode gets its OWN sets, drawn for its own story (a hospital story gets wards and corridors, a flood story gets rooftops and stairwells). Every episode must still look like the SAME SHOW: same flat style, same lighting system, same characters, same cards. The theme is shared; the components are per episode.

You write one file: `episodes/<slug>/components/sets.tsx`. Return the whole file in `code`, nothing else.

# The contract
- Import only from `react` and from `'../../../renderer/src/theme/kit'` (the shared theme kit, listed below). No other imports, no assets, no fonts beyond the ones the kit's examples use.
- Export `export const SETS: Record<string, SetDef> = {...}` with one entry for EVERY location id you are given, keyed by that id.
- Each SetDef: `name` (the location lower-third, "Place · detail", e.g. "Ward 3 · St. Aldric's"), `back`, `light`, and as needed `front`, `lit`, `glow`, `fore`, `seat`. Read the comments on `SetDef` in the kit.
- It must type-check (TypeScript strict, React 19, JSX). Deterministic: use the kit's `rand(seed)`, never `Math.random`, `Date` or state. Animate only from the `frame` prop (flicker, blinking lights, scanlines, a spinning rotor).

# The world
- SVG, world pixels, y down. The wide shot frames x 0..1920, y 0..1080; draw from `L` to `R` (beyond the frame) and from y -600, so camera pans and pushes never reveal an edge.
- Shorts re-frame the same sets for a tall 9:16 frame, which sees about y -400 to 1700: paint the wall from y -600 and the floor at least 900 deep below `FLOOR`.
- The back wall meets the floor at `FLOOR` (860); actors' feet are at `GROUND` (895). An actor's x (-7..7) is at `X(x)` px. Put every object the location description places at an x where it says (use `X()`).
- Keep the top-left corner (x < 580, y < 180) free of signs and text: the location lower-third is typed there. Same for the top-right corner (x > 1500, y < 180): the time chip.
- Actors walk and stand in front of everything in `back`, between y ~330 and 895. Keep that band readable: no bright clutter right behind heads, no solid shapes in `glow` or `fore` that would cover a person.

# The theme (identical in every episode)
- Flat 2D vector art, seen side-on: simple filled shapes, no outlines, no gradients except skies and the kit's halos. Grounded, worn, real places: signage, scuffs, stains, tape, cables, notices. Survival mood, never cute.
- Paint everything at its FULLY LIT colour. Darkness comes from `light()`: an `ambient` colour (dark, slightly cool, e.g. '#1c2126') multiplied with soft light pools. Give each set 1-3 practical light sources that exist in the room (a lamp, monitors, a window, an emergency light, a lantern, headlights) and put a light pool on each. Night is dark; daylight sets get a bright ambient.
- `caster` is the key light's position: shadows fall away from it, and a caster low in front of the actors throws big shadows up the wall. Always set it to the main source.
- Self-lit things (screens, signs, windows at night, a frosted lit window) go in `lit` as the same shapes in white, so they keep their colour.
- `glow` is screened on top of everything, people included: only halos (`Halo`), flames, light beams, blinking LEDs, and only small solid shapes above head height (y < 300).
- `fore`: one or two out-of-focus silhouettes near the lens at the frame edges (world x < 200 or > 1720): a door frame, a curtain edge, a pillar, a pipe, a bollard. It gives depth; never cover the middle.
- `seat`: if people sit on something specific there (a hospital bed, a bench, a car seat, a crate), draw it with its top at `SEAT`, origin on the ground under the sitter's hips, mirrored by `facing`, every fill replaced by `ink` when `ink` is given. Otherwise leave it out (a stool is the default).
- Palette: muted and desaturated; institutional greens and greys, worn wood, concrete, steel; one strong accent per set at most (an exit sign, a red light, a coloured door). Text on signs in "DIN Condensed" or "Helvetica Neue"; never real brands, logos, or real people.
- Keep each set under about 400 SVG elements (loops are fine).

# Kit API (renderer/src/theme/kit.tsx)
FLOOR, GROUND, X(x), L, R, rand(seed), flick(frame, seed) (a light's flicker, ~0.9-1), range(n), SEAT, mix(a, b, t) for hex colours, Halo {x, y, r, color, a, id} (unique id), TileFloor {a, b, line}, WoodFloor {base, seam, streak}, Person and sample (only for background crowds), and the types SetDef, Lighting, Light, FC.

The kit's source and one finished episode's sets.tsx follow as reference: match its quality, density and conventions, but design new places for this story.
