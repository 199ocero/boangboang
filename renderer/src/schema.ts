import {z} from 'zod';
import lib from '../../schema/library.json' with {type: 'json'};

export {lib};
const e = (k: keyof typeof lib) => z.enum(lib[k] as [string, ...string[]]);
// Claude's structured output sends every field (null when unused); hand-written JSON may omit them.
const opt = <T extends z.ZodType>(t: T) => t.nullable().optional();

export const CastMember = z.object({
	id: z.string(),
	name: z.string(),
	hat: e('hats'),
	color: z.string(), // stick figure colour, hex
	skin: e('skins'),
	size: opt(z.number()), // 1 = adult; a child is ~0.78
	hair: opt(e('hairs')), // long / bun read as a woman, messy / buzz as a man or boy
	outfit: opt(e('outfits')), // work clothes: lab_coat (doctor), scrubs (nurse), gown (patient); else hoodie, jacket, tee
});

export const Actor = z.object({
	id: z.string(),
	x: z.number(),
	facing: z.union([z.literal(1), z.literal(-1)]),
	action: e('actions'),
	expression: e('expressions'),
	hold: opt(z.string()), // a detail id the actor starts holding (phone, keys, capsule)
});

export const SystemEvent = z.object({
	op: e('system_ops'),
	label: z.string(), // e.g. "Level 2", "STR +3", "Skill: Iron Body"
	value: opt(z.number()),
});

export const Beat = z.object({
	word: z.number().int().min(0), // index into the scene's narration words
	actor: opt(z.string()),
	action: opt(e('actions')),
	expression: opt(e('expressions')),
	x: opt(z.number()), // walk/run to this x
	fx: opt(e('fx')),
	sfx: opt(z.string()), // sound cue description: `boang sfx` picks it from earshot, else ElevenLabs
	sfx_file: opt(z.string()), // filled by `boang sfx`
	sfx_dur: opt(z.number()), // seconds: cut the sound there (a drill burst, not the whole file)
	prop: opt(z.string()), // cue a detail prop in this scene: its next step starts on this word
	hold: opt(z.string()), // the actor now holds this detail ("none" = empty hands)
	system: opt(SystemEvent),
});

export const Card = z.object({
	style: e('card_styles'),
	kicker: z.string(),
	heading: z.string(),
	body: z.string(),
});

export const Scene = z.object({
	narration: z.string(),
	tone: opt(e('tones')), // narrator delivery, sent to ElevenLabs v3 as an audio tag
	kind: e('kinds'),
	set: z.string(), // a location id from the episode's own components (episodes/<slug>/components/sets.tsx)
	camera: e('camera_moves'),
	focus: opt(z.string()), // closeups: an actor id (their face) or a detail prop id (an insert shot of it)
	actors: z.array(Actor),
	props: z.array(z.object({kind: z.string(), x: z.number()})), // a library prop or one of the episode's details
	card: opt(Card),
	beats: z.array(Beat),
	// filled by `boang voice`: seconds relative to the chapter audio
	start: opt(z.number()),
	words: opt(z.array(z.number())),
});

export const Chapter = z.object({
	title: z.string(),
	scenes: z.array(Scene),
	audio: opt(z.string()),
	duration: opt(z.number()),
	// the chapter's score: a licensed track (path in the episode folder) looped under it, credited in CREDITS.md
	music: opt(z.object({file: z.string(), gain: opt(z.number()), trim: opt(z.number()), title: opt(z.string())})),
});

export const Location = z.object({
	id: z.string(), // snake_case, used as `set` in scenes
	name: z.string(), // shown on screen, e.g. "Ward 3 · St. Aldric's"
	description: z.string(), // what the set designer draws: layout, key objects, light source
});

export const Detail = z.object({
	id: z.string(), // snake_case, used as a prop kind / `hold` / `focus`
	description: z.string(), // what it looks like, where it sits, and what each cue animates
});

export const Episode = z.object({
	slug: opt(z.string()), // injected by `boang render`: picks episodes/<slug>/components
	title: z.string(),
	locations: opt(z.array(Location)),
	details: opt(z.array(Detail)),
	// the YouTube thumbnail: one tight shot (a scene's staging) + 2-3 huge words; rendered by `boang render`
	thumbnail: opt(z.object({title: z.string(), sub: opt(z.string()), frame: opt(z.number()), camera: opt(z.object({x: z.number(), y: z.number(), zoom: z.number()})), scene: opt(Scene.partial({narration: true, beats: true}))})),
	series: opt(z.string()),
	cast: z.array(CastMember),
	chapters: z.array(Chapter),
	// YouTube Shorts cut from this episode (`boang shorts`): runs of scenes, re-framed natively for 9:16
	shorts: opt(
		z.array(
			z.object({
				title: z.string(), // the Short's upload title
				hook: z.string(), // 2-5 huge words at the top for the first seconds
				// 0-based chapter, scenes from..to inclusive; `bridge` = a time-skip typed on black before this clip ("DAYS LATER · 2:00 AM")
				clips: z.array(z.object({chapter: z.number().int().min(0), from: z.number().int().min(0), to: z.number().int().min(0), bridge: opt(z.string())})),
			}),
		),
	),
});

export type Episode = z.infer<typeof Episode>;
export type Scene = z.infer<typeof Scene>;
export type Beat = z.infer<typeof Beat>;
export type CastMember = z.infer<typeof CastMember>;
export type Card = z.infer<typeof Card>;
