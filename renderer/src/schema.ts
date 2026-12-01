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
});

export const Actor = z.object({
	id: z.string(),
	x: z.number(),
	facing: z.union([z.literal(1), z.literal(-1)]),
	action: e('actions'),
	expression: e('expressions'),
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
	sfx: opt(z.string()), // prompt for ElevenLabs sound generation
	sfx_file: opt(z.string()), // filled by `boang sfx`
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
	set: e('sets'),
	camera: e('camera_moves'),
	focus: opt(z.string()), // actor id for closeups
	actors: z.array(Actor),
	props: z.array(z.object({kind: e('props'), x: z.number()})),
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
});

export const Episode = z.object({
	title: z.string(),
	series: opt(z.string()),
	cast: z.array(CastMember),
	chapters: z.array(Chapter),
});

export type Episode = z.infer<typeof Episode>;
export type Scene = z.infer<typeof Scene>;
export type Beat = z.infer<typeof Beat>;
export type CastMember = z.infer<typeof CastMember>;
export type Card = z.infer<typeof Card>;
