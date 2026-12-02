// A shot: the episode's own 2D set lit by its practical lights, side-on cartoon actors, and the shared
// cinematic layer: a reactive camera with parallax depth and depth of field, cast shadows, automatic
// reactions, motion graphics, grain and captions. Everything is a pure function of the frame.
import React, {useId} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {HIP, Person, SEAT, Stool, U, headY} from './rig/Person';
import {actorAt, startle, type ActorState, type TimedBeat} from './rig/track';
import type {CastMember} from './schema';
import {FLOOR, GROUND, LightPass, X, rand, type DetailDef, type SetDef} from './theme/kit';
import type {TimedScene} from './timeline';
import {CardView} from './ui/Card';
import {Captions} from './ui/Captions';
import {Grain} from './ui/Grain';
import {Graphics} from './ui/Graphics';
import {SystemWindow} from './ui/SystemWindow';
import {Prop} from './world/props';
import {lib} from './schema';

const LIB_PROPS = lib.props as string[];

type Cam = {x: number; y: number; zoom: number; roll: number};
const ease = (t: number) => 0.5 - Math.cos(Math.PI * Math.min(Math.max(t, 0), 1)) / 2;
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const NERVY = ['tense', 'scared', 'nervous', 'urgent', 'whispers'];
// sounds that make people in the room flinch
const SUDDEN = /knock|bang|slam|crash|thud|shatter|scream|crack|snap|bell|buzz|alarm|clang|boom|smash|thump|rattle/i;

/** 2D camera: framing from `kind`, movement from `camera`, nerves from `tone`, a punch-in on reactions. */
type Insert = {x: number; y: number; zoom: number}; // a closeup on a detail prop: world point + zoom
type Aim = {x: number; zoom: number; h: number}; // portrait framing (Shorts): see portraitAim
function cameraAt(t: TimedScene, f: number, actors: ActorState[], focus: ActorState | undefined, react: number, insert?: Insert, k = 1, aim?: Aim): Cam {
	const {kind, camera, tone} = t.scene;
	const p = ease(f / t.frames);
	const nerves = NERVY.includes(tone ?? '') ? 2.2 : tone === 'ominous' ? 1.5 : tone === 'calm' ? 0.6 : 1;
	const drift = (camera === 'static' ? 0.35 : 1) * nerves; // handheld: smooth sums of sines, more when tense
	const dx = drift * (6 * Math.sin(f * 0.031) + 3 * Math.sin(f * 0.077) + (nerves > 2 ? 1.6 * Math.sin(f * 0.41) : 0));
	const dy = drift * (4 * Math.sin(f * 0.023 + 1) + 2 * Math.sin(f * 0.061) + (nerves > 2 ? 1.2 * Math.sin(f * 0.37) : 0));
	const roll = (tone === 'ominous' || tone === 'scared' ? 1.2 * Math.sin(f * 0.02) : 0) + (camera === 'orbit' ? (p - 0.5) * 3 : 0);
	const punch = 1 + 0.07 * react;
	const pan = camera === 'pan_left' ? 1 - 2 * p : camera === 'pan_right' ? 2 * p - 1 : camera === 'orbit' ? p - 0.5 : 0;
	const tall = aim ? 1.15 : 1; // a narrow frame: closeups sit a little tighter so the face or object fills it
	if (kind === 'closeup' && insert) {
		const zoom = tall * insert.zoom * (camera === 'slow_push' ? 0.92 + 0.12 * p : camera === 'zoom_out' ? 1.1 - 0.15 * p : 1);
		return {x: insert.x + pan * 30 + dx * 0.5, y: insert.y + dy * 0.5, zoom: zoom * punch, roll};
	}
	if (kind === 'closeup' && focus) {
		const zoom = camera === 'slow_push' ? 1.9 + 0.4 * p : camera === 'zoom_out' ? 2.35 - 0.5 * p : 2.1;
		return {x: X(focus.x) + focus.facing * 20 + pan * 50 + dx, y: GROUND - headY(focus.pose) * k + 90 + dy, zoom: tall * zoom * punch, roll};
	}
	if (aim) {
		// portrait wide: aim at the story's subject, keep the moves; the ground sits ~2/3 down the tall frame
		const zoom = aim.zoom * (camera === 'slow_push' ? 1 + 0.12 * p : camera === 'zoom_out' ? 1.15 - 0.15 * p : 1) * punch;
		return {x: aim.x - pan * 60 + dx, y: GROUND - (0.16 * aim.h) / zoom + dy, zoom, roll};
	}
	const mid = actors.length ? actors.reduce((s, a) => s + X(a.x), 0) / actors.length : 960;
	const mover = actors.find((a) => a.action === 'walk' || a.action === 'run');
	const follow = (x: number) => (mover ? lerp(x, X(mover.x), 0.45) : x); // the camera drifts with whoever moves
	if (camera === 'slow_push') return {x: follow(lerp(960, mid, 0.4 * p)) + dx, y: lerp(540, 600, p) + dy, zoom: (1 + 0.18 * p) * punch, roll};
	if (camera === 'zoom_out') return {x: follow(lerp(mid, 960, p)) + dx, y: lerp(610, 540, p) + dy, zoom: (1.25 - 0.25 * p) * punch, roll};
	return {x: follow(960 - pan * 130) + dx, y: 540 + dy, zoom: (pan ? 1.1 : 1.03) * punch, roll};
}

/**
 * Portrait (Shorts) wide shots: a 9:16 frame can't hold the whole 16:9 room, so it frames whoever or whatever the
 * story is on right now: the actors and props cued in the last 2 s, plus anyone walking (else the focus). Then it
 * keeps as much of the rest of the shot as fits (the actors, or the props when nobody is there), nearest first, so a
 * crowd stays in frame while the bell it turns to rings. Each cue starts an
 * 18-frame ease toward the new framing (a pure function of the frame, like everything else).
 */
function portraitAim(beats: TimedBeat[], f: number, at: Record<string, ActorState>, props: {kind: string; x: number}[], details: Record<string, DetailDef>, focusId: string, w: number, h: number): Aim {
	const HOLD = 60, BLEND = 18, MIN = 0.95, MAX = 1.35, PAD = 260;
	const propX = (kind: string) => props.filter((p) => p.kind === kind).map((p) => X(p.x) + (details[kind]?.focus?.x ?? 0));
	const cued = beats.filter((b) => (b.actor && at[b.actor]) || (b.prop && propX(b.prop).length));
	const walkers = Object.values(at).filter((a) => a.action === 'walk' || a.action === 'run').map((a) => X(a.x));
	const target = (g: number) => {
		const recent = cued.filter((b) => b.frame <= g && g - b.frame < HOLD).sort((a, b) => b.frame - a.frame); // newest first
		const now = [...recent.flatMap((b) => [...(b.actor && at[b.actor] ? [X(at[b.actor].x)] : []), ...(b.prop ? propX(b.prop) : [])]), ...walkers];
		const actors = Object.values(at).map((a) => X(a.x));
		const rest = actors.length ? actors : props.map((p) => X(p.x));
		const lead = now[0] ?? (at[focusId] ? X(at[focusId].x) : rest[0] ?? 960);
		let lo = lead, hi = lead;
		for (const x of [...now, ...rest.sort((a, b) => Math.abs(a - lead) - Math.abs(b - lead))])
			if (Math.max(hi, x) - Math.min(lo, x) + PAD <= w / MIN) [lo, hi] = [Math.min(lo, x), Math.max(hi, x)];
		return {x: (lo + hi) / 2, zoom: Math.min(MAX, Math.max(MIN, (0.8 * w) / (hi - lo + PAD)))};
	};
	const keys = [...new Set([0, ...cued.flatMap((b) => [b.frame, b.frame + HOLD])])].filter((k) => k <= f).sort((a, b) => a - b);
	let from = target(0), to = from, start = 0;
	const at_ = (g: number) => {
		const u = ease((g - start) / BLEND);
		return {x: lerp(from.x, to.x, u), zoom: lerp(from.zoom, to.zoom, u)};
	};
	for (const k of keys.slice(1)) [from, to, start] = [at_(k), target(k), k];
	return {...at_(f), h};
}

const toScreen = (cam: Cam, x: number, y: number, w = 1920, h = 1080) => [w / 2 + (x - cam.x) * cam.zoom, h / 2 + (y - cam.y) * cam.zoom];
/** The camera transform for a depth layer: k < 1 is farther (moves and zooms less), k > 1 is nearer. */
const layer = (cam: Cam, k: number, w = 1920, h = 1080) =>
	`translate(${w / 2} ${h / 2}) rotate(${cam.roll}) scale(${1 + (cam.zoom - 1) * k}) translate(${-(960 + (cam.x - 960) * k)} ${-(540 + (cam.y - 540) * k)})`;

const chestY = (a?: ActorState) => GROUND - (a ? HIP + a.pose.y * U + 110 : 340);

/**
 * The infected don't stand like people: hunched over, head hanging, arms half up, and every couple of seconds a
 * sudden sideways jerk of the head (each one on its own clock), which is what makes them wrong to look at.
 */
function infected(st: ActorState, id: string, f: number): ActorState {
	let h = 7;
	for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973;
	const t = (f + h * 7) % 67;
	const jerk = t < 3 ? [0.5, 0.42, 0.2][t] * (h % 2 ? 1 : -1) : 0;
	const low = ['sleep', 'fall', 'crouch', 'cower'].includes(st.action);
	const p = st.pose;
	return {...st, pose: low ? p : {...p, lean: p.lean + 0.2, head: p.head + 0.28 + jerk, rs: Math.max(p.rs, 0.9), re: p.re * 0.5, ls: Math.max(p.ls, 0.8), le: p.le * 0.5}};
}

/** Matter (blood): drawn before the light pass, so the room's light falls on it. */
const Blood: React.FC<{b: TimedBeat; f: number; at?: ActorState; seed: number}> = ({b, f, at, seed}) => {
	const t = (f - b.frame) / 30;
	if (t < 0 || b.fx !== 'blood') return null;
	const ox = X(at?.x ?? 0), facing = at?.facing ?? 1, top = at ? GROUND - headY(at.pose) : GROUND - 420;
	return (
		<g>
			{Array.from({length: 14}, (_, i) => {
				const r = (n: number) => rand(seed + 5 + i * n);
				const vx = -facing * (160 + r(1) * 340), vy = -(120 + r(7) * 420), g = 1400;
				const land = (-vy + Math.sqrt(vy * vy + 2 * g * (GROUND - top + r(3) * 30))) / g;
				const tt = Math.min(t, land);
				const x = ox + vx * tt, y = top + vy * tt + (g * tt * tt) / 2;
				if (t < land) return <circle key={i} cx={x} cy={y} r={3 + r(5) * 4} fill="#9e1218" />;
				const s = (8 + r(5) * 14) * Math.min(1, (t - land) * 12);
				return <ellipse key={i} cx={x} cy={y} rx={s} ry={s * 0.3} fill="#6e0c12" />;
			})}
		</g>
	);
};

/** Emissive fx (sparks, slash, aura): drawn after the light pass so they glow. */
const Glowing: React.FC<{b: TimedBeat; f: number; at?: ActorState; seed: number}> = ({b, f, at, seed}) => {
	const t = (f - b.frame) / 30;
	if (t < 0) return null;
	const ox = X(at?.x ?? 0), facing = at?.facing ?? 1, cy = chestY(at);
	if (b.fx === 'particles' && t < 1.6)
		return (
			<g>
				{Array.from({length: 16}, (_, i) => {
					const r = (n: number) => rand(seed + i * n);
					const a = r(1) * Math.PI;
					const v = 300 + r(7) * 600, kd = 2.4, g = 1300;
					const e = 1 - Math.exp(-kd * t);
					const x = ox + ((Math.cos(a) * v * 0.6 - facing * 280) / kd) * e;
					const vy0 = -Math.sin(a) * v * 0.7 - 100; // up is -y; drag + gravity in closed form
					const y = Math.min(GROUND, cy + (g / kd) * t + ((vy0 - g / kd) / kd) * e);
					const life = 0.5 + r(9) * 0.6;
					const fade = Math.min(1, Math.max(0, (life - t) / 0.4));
					return fade > 0 ? <circle key={i} cx={x} cy={y} r={3 + r(5) * 4} fill={['#fff3d6', '#ffc46b', '#ff8a3c'][i % 3]} opacity={fade} /> : null;
				})}
			</g>
		);
	if (b.fx === 'slash' && t < 0.4) {
		const sweep = interpolate(t, [0, 0.12], [0.3, 2.3], {extrapolateRight: 'clamp'});
		const r = 150, a0 = -1.2;
		const pt = (a: number) => `${ox + facing * (60 + Math.cos(a) * r)} ${cy + Math.sin(a) * r}`;
		return <path d={`M${pt(a0)} A${r} ${r} 0 0 ${facing === 1 ? 1 : 0} ${pt(a0 + sweep)}`} fill="none" stroke="#eaf8ff" strokeWidth={10} strokeLinecap="round" opacity={1 - t / 0.4} />;
	}
	if (b.fx === 'aura' && t < 2.6) {
		const fade = Math.min(1, (2.6 - t) * 2, t * 4);
		return (
			<g>
				{[0, 1, 2].map((i) => {
					const q = (t * 1.1 + i / 3) % 1;
					return <ellipse key={i} cx={ox} cy={GROUND - q * 520} rx={110 - q * 40} ry={22} fill="none" stroke="#f2c94c" strokeWidth={6} opacity={(1 - q) * fade} />;
				})}
				<circle cx={ox} cy={GROUND - 260} r={300} fill="#f2c94c" opacity={0.12 * fade} />
			</g>
		);
	}
	return null;
};

export const SceneView: React.FC<{t: TimedScene; cast: CastMember[]; sets: Record<string, SetDef>; details?: Record<string, DetailDef>; location?: string; still?: boolean; cam?: {x: number; y: number; zoom: number}}> = ({t, cast, sets, details = {}, location, still, cam: fixed}) => {
	const f = useCurrentFrame();
	const {fps, width: W, height: H} = useVideoConfig();
	const portrait = H > W; // a Short: same world, re-framed for 9:16
	const id = useId().replace(/[^a-zA-Z0-9]/g, '');
	const s = t.scene;
	const beats: TimedBeat[] = s.beats.map((b) => ({...b, frame: t.words[Math.min(b.word, t.words.length - 1)] ?? 0}));
	// sudden events everyone reacts to (except whoever causes them)
	const events = beats.filter((b) => b.fx === 'shake' || b.fx === 'flash' || (b.sfx && SUDDEN.test(b.sfx)) || ['turn_scared', 'fall', 'punch'].includes(b.action ?? ''));
	const states = s.actors.map((a) => {
		const st = actorAt(a as never, beats, f, s.tone, events.filter((b) => b.actor !== a.id).map((b) => b.frame));
		return {a, st: cast.find((m) => m.id === a.id)?.skin === 'zombie' ? infected(st, a.id, f) : st};
	});
	const byId = Object.fromEntries(states.map(({a, st}) => [a.id, st]));
	const react = Math.max(0, ...events.map((b) => startle(f - b.frame)));
	for (const p of s.props) if (!details[p.kind] && !LIB_PROPS.includes(p.kind)) throw new Error(`Prop "${p.kind}" is neither a library prop nor one of this episode's details (components/details.tsx).`);
	// each beat that cues a detail prop starts its next step
	const steps = (kind: string) => beats.filter((b) => b.prop === kind).map((b) => f - b.frame);
	const shot = s.props.find((p) => p.kind === s.focus && details[p.kind]?.focus);
	const fo = shot && details[shot.kind].focus!;
	const insert = shot && fo ? {x: X(shot.x) + (fo.x ?? 0), y: GROUND - fo.y, zoom: fo.zoom} : undefined;
	const focusId = s.focus ?? s.actors[0]?.id ?? '';
	// a fixed camera (thumbnails) or the shot's own moves
	const cam = fixed ? {...fixed, roll: 0} : cameraAt(t, f, states.map((x) => x.st), byId[focusId], react, insert, cast.find((m) => m.id === focusId)?.size ?? 1, portrait ? portraitAim(beats, f, byId, s.props, details, focusId, W, H) : undefined);
	const set = sets[s.set];
	if (!set && s.kind !== 'card') throw new Error(`Scene uses set "${s.set}", which this episode's components don't define (${Object.keys(sets).join(', ')}).`);
	const lighting = set?.light(f);
	const castOf = (aid: string) => cast.find((m) => m.id === aid) ?? {id: aid, name: aid, hat: 'none', color: '#777777', skin: 'normal'};
	const Seat = set?.seat ?? Stool;
	const bedded = (st: ActorState) => st.action === 'sleep' && !!set?.seat;
	// lying back moves the body behind the feet; slide it forward so it lies along the bed, head by the headboard
	const lie = (st: ActorState) => (bedded(st) ? Math.min(1, st.pose.rot / 1.57) : 0);
	// lying on the back puts the spine ~40px under the feet line; raise it onto the mattress (top at SEAT + 6)
	const size = (aid: string) => castOf(aid).size ?? 1;
	// a child sits lower on an adult seat: raise them so they sit on it, not in it
	const lift = (st: ActorState, aid: string) => {
		const k = size(aid);
		return `translate(${st.facing * 40 * lie(st)} ${-(SEAT + 6 + 34 * k) * lie(st) - (st.seated ? SEAT * (1 - k) : 0)})`;
	};
	const closeup = s.kind === 'closeup';
	const item = (st: ActorState) => {
		const D = st.hold ? details[st.hold] : undefined;
		return D ? <D.draw frame={f} steps={[f - st.held]} held arm={st.pose.rs + st.pose.re} /> : undefined;
	};
	type Layer = 'back' | 'front' | 'unlit';
	const prop = (p: {kind: string; x: number}, i: number, layer: Layer) => {
		const D = details[p.kind];
		if ((D?.unlit ? 'unlit' : D?.front ? 'front' : 'back') !== layer) return null;
		return (
			<g key={i} transform={`translate(${X(p.x)} ${D ? GROUND : GROUND - 20})`}>
				{D ? <D.draw frame={f} steps={steps(p.kind)} /> : <Prop kind={p.kind} frame={f} />}
			</g>
		);
	};

	// shake + flash are screen-space; shake is a decaying oscillation (jolt + settle), not per-frame jitter
	let shake = 0;
	let sd = 0;
	let flash = 0;
	let dim = 0;
	for (const b of beats) {
		const d = f - b.frame;
		if (b.fx === 'shake' && d >= 0 && d < 30 && Math.exp(-d / 6) > shake) [shake, sd] = [Math.exp(-d / 6), d];
		if (b.fx === 'flash' && d >= 0 && d < 10) flash = Math.max(flash, 1 - d / 10);
		// the room's lights: a stutter that recovers, or a cut that stays dark (after two dying blinks)
		if (b.fx === 'flicker' && d >= 0 && d < 50) dim = Math.max(dim, rand(Math.floor(d / 3) + b.frame) > 0.45 ? 0.75 : 0.1);
		if (b.fx === 'lights_out' && d >= 0) dim = Math.max(dim, d < 4 ? 0.8 : d < 8 ? 0.2 : d < 11 ? 0.8 : d < 13 ? 0.35 : 0.72);
	}
	// tense lines sit darker, and now and then the lights nearly die for a couple of frames
	const DREAD = ['ominous', 'scared', 'tense', 'whispers', 'nervous'];
	const dread = DREAD.includes(s.tone ?? '') ? 0.05 + (rand(Math.floor((t.from + f) / 2) * 3 + 11) > 0.975 ? 0.4 : 0) : 0;
	const sx = shake * 22 * Math.sin(sd * 2.1 + 0.6);
	const sy = shake * 14 * Math.cos(sd * 2.9);
	// props + actors; with `ink` they become the silhouette mask for the second light pass
	const people = (ink?: string) => [
		<g key="props" style={ink ? {filter: 'brightness(0) invert(1)'} : undefined}>
			{s.props.map((p, i) => prop(p, i, 'back'))}
		</g>,
		...states.map(({a, st}) => (
			<g key={a.id} transform={`translate(${X(st.x)} ${GROUND})`}>
				{!ink && <ellipse cx={0} cy={4} rx={80} ry={11} fill="#000" opacity={0.4} />}
				{(st.seated || bedded(st)) && <Seat ink={ink} facing={st.facing} id={a.id} lying={bedded(st)} frame={f} />}
				<g transform={lift(st, a.id)}>
					<Person cast={castOf(a.id)} scale={size(a.id)} pose={st.pose} facing={st.facing} expression={st.expression} ink={ink} blink={st.blink} speak={st.speak} hold={item(st)} cover={st.action === 'sleep' && st.pose.rot > 1.1} />
				</g>
			</g>
		)),
		<g key="front" style={ink ? {filter: 'brightness(0) invert(1)'} : undefined}>
			{s.props.map((p, i) => prop(p, i, 'front'))}
		</g>,
	];
	const silhouette = (st: ActorState, aid: string) => (
		<>
			{(st.seated || bedded(st)) && <Seat ink="#000" facing={st.facing} id={aid} lying={bedded(st)} frame={f} />}
			<g transform={lift(st, aid)}>
				<Person cast={castOf(aid)} scale={size(aid)} pose={st.pose} facing={st.facing} expression={st.expression} ink="#000000" hold={item(st)} cover={st.action === 'sleep' && st.pose.rot > 1.1} />
			</g>
		</>
	);

	let scene: React.ReactNode = null;
	if (set && lighting) {
		const [Back, Front, Lit, Glow, Fore] = [set.back, set.front, set.lit, set.glow, set.fore];
		const [cx, cy] = lighting.caster;
		const low = cy > FLOOR - 120; // a light near the floor throws shadows up the wall behind
		const ahead = cy > FLOOR; // ...and lays them back across the floor toward the wall
		scene = (
			<svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{position: 'absolute'}}>
				<defs>
					<filter id={`${id}soft`} x="-50%" y="-50%" width="200%" height="200%">
						<feGaussianBlur stdDeviation={8} />
					</filter>
					{/* depth of field: closeups throw the room out of focus; the foreground is always soft */}
					<filter id={`${id}dof`} x="-10%" y="-10%" width="120%" height="120%">
						<feGaussianBlur stdDeviation={(closeup ? 5 : 1.2) / cam.zoom} />
					</filter>
					<filter id={`${id}fore`} x="-20%" y="-20%" width="140%" height="140%">
						<feGaussianBlur stdDeviation={9} />
					</filter>
					{/* userSpaceOnUse: mask content lives in the camera group's space, like the actors */}
					<mask id={`${id}people`} maskUnits="userSpaceOnUse" x={-4000} y={-3000} width={10000} height={8000}>
						{people('#ffffff')}
					</mask>
				</defs>
				<g transform={layer(cam, 1, W, H)}>
					<g filter={`url(#${id}dof)`}>
						<Back frame={f} />
					</g>
					{states.map(({a, st}) => {
						const ax = X(st.x);
						const away = Math.max(-1, Math.min(1, (ax - cx) / 500));
						const near = Math.max(0, 1 - Math.abs(ax - cx) / 1300);
						return (
							<g key={a.id}>
								{/* floor shadow, laid away from the key light */}
								<g transform={`translate(${ax} ${GROUND}) skewX(${(ahead ? -1 : 1) * away * 50}) scale(1 ${ahead ? 0.26 : -0.2})`} opacity={0.45} filter={`url(#${id}soft)`}>
									{silhouette(st, a.id)}
								</g>
								{/* a low light in front throws a bigger, softer shadow up the wall */}
								{low && (
									<g transform={`translate(${ax + (ax - cx) * 0.3} ${FLOOR}) scale(1.22)`} opacity={0.5 * near} filter={`url(#${id}soft)`}>
										{silhouette(st, a.id)}
									</g>
								)}
							</g>
						);
					})}
					{/* light the room (self-lit screens/windows painted white into the light map), then the actors in a
					    second pass masked to their silhouettes, so a bright screen never lights a person */}
					<LightPass lighting={lighting} id={`${id}l`}>{Lit && <Lit frame={f} />}</LightPass>
					{people()}
					<g mask={`url(#${id}people)`} style={{mixBlendMode: 'multiply'}}>
						<LightPass lighting={lighting} id={`${id}p`} />
					</g>
					{s.props.map((p, i) => prop(p, i, 'unlit'))}
					{Front && <Front frame={f} />}
					{beats.map((b, i) => (b.fx === 'blood' ? <Blood key={i} b={b} f={f} at={b.actor ? byId[b.actor] : undefined} seed={i * 31 + 7} /> : null))}
					<g style={{mixBlendMode: 'screen'}}>
						{Glow && <Glow frame={f} />}
						{beats.map((b, i) => (b.fx ? <Glowing key={i} b={b} f={f} at={b.actor ? byId[b.actor] : undefined} seed={i * 31 + 7} /> : null))}
					</g>
				</g>
				{/* foreground pieces are placed for the 16:9 frame's edges; a narrow frame that tracks the action would put them across faces */}
				{Fore && !portrait && (
					<g transform={layer(cam, 1.45, W, H)} filter={`url(#${id}fore)`}>
						<Fore frame={f} />
					</g>
				)}
			</svg>
		);
	}

	return (
		<AbsoluteFill style={{background: '#000'}}>
			<AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px) scale(${1 + 0.045 * shake})`}}>
				{s.kind === 'card' && s.card ? (
					<CardView card={s.card} />
				) : (
					<>
						{/* survival-horror grade: drained colour, crushed blacks, a cold cast */}
						<AbsoluteFill style={{filter: 'saturate(0.8) contrast(1.06) brightness(1.08)'}}>{scene}</AbsoluteFill>
						<AbsoluteFill style={{background: '#7d97aa', mixBlendMode: 'multiply', opacity: 0.12}} />
						{(dim > 0 || dread > 0) && <AbsoluteFill style={{background: '#05070a', opacity: Math.max(dim, dread)}} />}
						<AbsoluteFill style={{background: 'radial-gradient(ellipse 72% 66% at 50% 52%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.68) 100%)'}} />
						<Grain amount={0.08} />
					</>
				)}
				{beats.map((b, i) => {
					if (b.fx !== 'damage_number' || f < b.frame || f > b.frame + 40) return null;
					const at = b.actor ? byId[b.actor] : undefined;
					const [x, y] = toScreen(cam, X(at?.x ?? 0), at ? GROUND - headY(at.pose) - 110 : 300, W, H);
					const d = f - b.frame;
					return (
						<div key={i} style={{position: 'absolute', left: x, top: y - d * 2.5, transform: 'translate(-50%,-50%)', font: '900 80px "Arial Black", sans-serif', color: '#ff5a4a', WebkitTextStroke: '6px #2a1410', paintOrder: 'stroke', opacity: 1 - d / 40}}>
							-{b.system?.value ?? Math.round(10 + rand(i) * 90)}
						</div>
					);
				})}
			</AbsoluteFill>
			{!still && (
				<>
					{beats.map((b, i) =>
						b.system ? (
							<Sequence key={i} from={b.frame} durationInFrames={Math.round(fps * 2.6)} layout="none">
								<SystemWindow event={b.system} />
							</Sequence>
						) : null,
					)}
					<AbsoluteFill style={{background: '#fff', opacity: flash}} />
					{s.kind !== 'card' && <Graphics narration={s.narration} words={t.words} location={location} />}
					<Captions narration={s.narration} words={t.words} />
					{beats.map((b, i) =>
						b.sfx_file ? (
							// sfx_dur cuts a cue where its action stops (a drill burst, not the whole file), fading out instead of clicking
						<Sequence key={i} from={b.frame} durationInFrames={b.sfx_dur ? Math.round(b.sfx_dur * fps) : undefined} layout="none">
								<Audio src={staticFile(b.sfx_file)} volume={(v) => 0.32 * (b.sfx_dur ? Math.min(1, (b.sfx_dur * fps - v) / 6) : 1)} />
							</Sequence>
						) : null,
					)}
				</>
			)}
		</AbsoluteFill>
	);
};
