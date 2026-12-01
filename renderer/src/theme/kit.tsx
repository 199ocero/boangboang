// The show's theme kit: everything an episode's own set components build on, so every episode looks like
// the same show. Sets live in episodes/<slug>/components/sets.tsx (see prompts/sets.md); only the theme lives here.
// Flat 2D sets in world pixels (SVG, y down). The wide shot frames x 0..1920, y 0..1080; sets run past
// the frame so camera moves never show an edge. Actors stand on GROUND; x (-7..7) maps through X().
// Lighting: every set is painted fully lit, then LightPass multiplies it by a light map (ambient + lights),
// and `glow` (flames, screens, lamps) is screened on top so emissive things stay bright.
import React from 'react';
export {Person, SEAT, mix} from '../rig/Person';
export {sample} from '../rig/actions';

export const FLOOR = 860; // where the back wall meets the floor
export const GROUND = 895; // actors' feet
export const X = (x: number) => 960 + x * 130;

export type Light = {x: number; y: number; rx: number; ry: number; color: string; power: number};
export type Lighting = {ambient: string; lights: Light[]; caster: [number, number]}; // caster: the key light; actors' shadows fall away from it (and up the wall when it sits low in front)
export type FC = React.FC<{frame: number}>;
// back/front: lit by the light map. lit: white shapes painted into the light map, so self-lit things (screens,
// windows) keep full colour. glow: screened on top of everything, so only halos and things above head height.
export type SetDef = {
	name: string; // location lower-third, e.g. "Ward 3 · St. Aldric's"
	back: FC; // the room itself, lit by the light map
	front?: FC; // objects in front of the actors that the room light still falls on
	lit?: FC; // white shapes painted into the light map: self-lit things keep full colour (screens, windows)
	glow?: FC; // screened on top: halos, flames, beams (keep solid shapes out of actors' way)
	fore?: FC; // foreground silhouettes close to the lens: fast parallax, out of focus, unlit
	seat?: React.FC<{ink?: string; facing: 1 | -1; id?: string; lying?: boolean; frame?: number}>; // what an actor sits or sleeps on (default: a stool); origin = ground under the hips, top at SEAT. `id` = who (a patient's bed vs a visitor's chair), `lying` = asleep on it
	light: (frame: number) => Lighting;
};

/**
 * A story object the narration names (bike locks on a door, a bracket and its 3 screws, a bleach bottle
 * dripping 8 drops, a phone ringing): drawn on the set as a scene prop, or in an actor's hand (`hold`).
 * It animates itself from `steps`: one entry per beat that cues it (`prop` on a beat), the frames since that
 * cue (negative = not reached yet), so each cue can start the next step: the bracket goes up, screw 1, 2, 3.
 * With no cues `steps` is empty: draw the object's finished state. Held items get [frames since picked up].
 */
export type DetailProps = {frame: number; steps: number[]; held?: boolean; arm?: number}; // arm: held items, the forearm's swing (radians): rotate(-arm) aligns +y with the forearm, toward the hand
export type DetailDef = {
	draw: React.FC<DetailProps>; // origin = the ground at the prop's x (y up is negative); held: the hand
	focus?: {x?: number; y: number; zoom: number}; // insert shot: a closeup with `focus` = this id frames (x, y above the ground) at zoom
	front?: boolean; // drawn in front of the actors (a chain across a door someone stands behind)
	unlit?: boolean; // self-lit (a screen, a display, something under a torch): keeps full colour in a dark room. Drawn over actors, so only where nobody stands in front of it
};
/** An episode's own YouTube thumbnail art (1920x1080, drawn larger than life): its cast, title and sub come from episode.json `thumbnail`. */
export type ThumbDef = React.FC<{cast: import('../schema').CastMember[]; title: string; sub?: string | null}>;
/** Frames since cue `i`, or -1 before it (and before any cue when `i` is past the last one). */
export const step = (steps: number[], i: number) => (i < steps.length ? steps[i] : -1);
/** 0→1 progress over `len` frames after cue `i`, eased. 0 before the cue. */
export const prog = (steps: number[], i: number, len: number) => {
	const t = Math.min(Math.max(step(steps, i) / len, 0), 1);
	return 0.5 - Math.cos(Math.PI * t) / 2;
};

/** Deterministic pseudo-random in [0,1): renders must be identical across frames and machines. */
export const rand = (seed: number) => {
	const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
	return s - Math.floor(s);
};
export const flick = (f: number, seed = 0) => 0.92 + 0.04 * Math.sin(f * 0.37 + seed) + 0.03 * Math.sin(f * 0.91 + seed * 2) + 0.02 * (rand(Math.floor(f / 3) + seed) - 0.5);
export const range = (n: number) => Array.from({length: n}, (_, i) => i);
export const L = -700, R = 2620; // set extent in x

/** Multiplies everything drawn so far by the light map. */
export const LightPass: React.FC<{lighting: Lighting; id: string; children?: React.ReactNode}> = ({lighting, id, children}) => (
	<g style={{mixBlendMode: 'multiply'}}>
		<defs>
			{lighting.lights.map((l, i) => (
				<radialGradient key={i} id={`${id}${i}`}>
					<stop offset="0" stopColor={l.color} stopOpacity={l.power} />
					<stop offset="0.3" stopColor={l.color} stopOpacity={0.85 * l.power} />
					<stop offset="0.6" stopColor={l.color} stopOpacity={0.5 * l.power} />
					<stop offset="0.85" stopColor={l.color} stopOpacity={0.16 * l.power} />
					<stop offset="1" stopColor={l.color} stopOpacity={0} />
				</radialGradient>
			))}
		</defs>
		<rect x={-4000} y={-3000} width={10000} height={8000} fill={lighting.ambient} />
		{lighting.lights.map((l, i) => (
			<ellipse key={i} cx={l.x} cy={l.y} rx={l.rx} ry={l.ry} fill={`url(#${id}${i})`} style={{mixBlendMode: 'screen'}} />
		))}
		{children}
	</g>
);

/** Soft additive halo (lamps, flames, screens). Use inside a `glow` layer. */
export const Halo: React.FC<{x: number; y: number; r: number; color: string; a: number; id: string}> = ({x, y, r, color, a, id}) => (
	<>
		<radialGradient id={id}>
			<stop offset="0" stopColor={color} stopOpacity={a} />
			<stop offset="0.4" stopColor={color} stopOpacity={a * 0.35} />
			<stop offset="1" stopColor={color} stopOpacity={0} />
		</radialGradient>
		<circle cx={x} cy={y} r={r} fill={`url(#${id})`} />
	</>
);

/** Wooden plank floor seen slightly from above: rows grow taller toward the camera. */
export const WoodFloor: React.FC<{base: string; seam: string; streak: string}> = ({base, seam, streak}) => {
	let y = FLOOR;
	const rows = range(16).map((i) => {
		const h = 18 + i * 4;
		const r = {y, h, i};
		y += h;
		return r;
	});
	return (
		<g>
			<rect x={L} y={FLOOR} width={R - L} height={900} fill={base} />
			{rows.map(({y, h, i}) => (
				<g key={i}>
					<rect x={L} y={y} width={R - L} height={2} fill={seam} />
					{range(14).map((k) => {
						const x = L + ((i * 137) % 260) + k * 260;
						return <rect key={k} x={x} y={y} width={2} height={h} fill={seam} opacity={0.7} />;
					})}
					{range(9).map((k) => (
						<rect key={`s${k}`} x={L + rand(i * 31 + k) * (R - L)} y={y + h * (0.3 + rand(i + k * 7) * 0.4)} width={30 + rand(k * 3 + i) * 50} height={3 + i * 0.3} rx={2} fill={streak} opacity={0.55} />
					))}
				</g>
			))}
		</g>
	);
};

export const TileFloor: React.FC<{a: string; b: string; line: string}> = ({a, b, line}) => (
	<g>
		<rect x={L} y={FLOOR} width={R - L} height={900} fill={a} />
		{range(30).map((k) => (
			<rect key={k} x={L + k * 120} y={FLOOR} width={60} height={900} fill={b} opacity={0.35} />
		))}
		{range(10).map((k) => (
			<rect key={`h${k}`} x={L} y={FLOOR + k * (22 + k * 5)} width={R - L} height={2} fill={line} />
		))}
	</g>
);
