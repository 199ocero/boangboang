import type {Beat} from '../schema';
import {FPS} from '../timeline';
import {BASE, BLEND, blend, sample, speedOf, thenOf, type Pose} from './actions';

export type ActorStart = {id: string; x: number; facing: 1 | -1; action: string; expression: string; hold?: string | null};
export type TimedBeat = Beat & {frame: number};
// hold: the detail in the near hand and the frame it was picked up; asleep: eyes shut, under the covers
export type ActorState = {x: number; facing: 1 | -1; expression: string; action: string; pose: Pose; blink: boolean; speak: number; hold: string | null; held: number; asleep: boolean; seated: boolean};

const MOVES = ['walk', 'run'];
// Actions that need the legs: they get a seated actor up. Anything else (point, wave, talk, read, drink, nod,
// shiver, hands_on_head...) is acted from the waist up while they stay sitting: a patient in bed gestures, he doesn't stand.
const LEGS = ['walk', 'run', 'crouch', 'cower', 'fall', 'sleep', 'push', 'pick_up', 'search', 'stack_shelf', 'punch', 'sword_slash', 'cast'];

/** Replays an actor's beats up to frame `f` (frame-by-frame, so it is a pure function of f). */
/** Startle envelope for a sudden event `d` frames ago: snaps in over 3 frames, settles over ~1 s. */
export const startle = (d: number) => (d < 0 || d > 36 ? 0 : d < 3 ? d / 3 : Math.exp(-(d - 3) / 9));

/** `jolts`: frames of sudden events (bangs, knocks, someone else's scare) this actor reacts to. */
export function actorAt(a: ActorStart, beats: TimedBeat[], f: number, tone?: string | null, jolts: number[] = []): ActorState {
	let {x, facing, expression, action} = a;
	let start = -BLEND;
	let prev = action;
	let prevStart = -BLEND;
	let target: number | null = null;
	let hold = a.hold && a.hold !== 'none' ? a.hold : null;
	let held = -BLEND;
	const mine = beats.filter((b) => b.actor === a.id);
	let seated = action === 'sit';
	const set = (name: string, t: number) => {
		if (name === 'sit') seated = true;
		else if (LEGS.includes(name)) seated = false;
		if (name === action) return;
		prev = action;
		prevStart = start;
		action = name;
		start = t;
	};
	for (let t = 0; t <= f; t++) {
		for (const b of mine) {
			if (b.frame !== t) continue;
			if (b.expression) expression = b.expression;
			if (b.hold) [hold, held] = [b.hold === 'none' ? null : b.hold, t];
			if (b.action) set(b.action, t);
			if (b.x != null && b.x !== x) {
				target = b.x;
				facing = b.x > x ? 1 : -1;
				if (!MOVES.includes(action)) set('walk', t);
			}
		}
		const then = thenOf(action);
		if (then && t - start >= then.after) set(then.next, t);
		if (target != null) {
			const step = (speedOf(action) || 1.6) / FPS;
			if (Math.abs(target - x) <= step) {
				x = target;
				target = null;
				if (MOVES.includes(action)) set('idle', t);
			} else x += Math.sign(target - x) * step;
		}
	}
	let pose = blend(sample(prev, f - prevStart), sample(action, f - start), (f - start) / BLEND);
	if (seated && action !== 'sit') {
		const sit = sample('sit', 999);
		pose = {...pose, y: sit.y, lh: sit.lh, lk: sit.lk, rh: sit.rh, rk: sit.rk, rot: 0, lean: sit.lean + (pose.lean - BASE.lean) * 0.6};
	}
	// reaction: flinch back, hands half up, head snaps toward the sound; a calm face reads surprised for a beat
	const jolt = Math.max(0, ...jolts.map((j) => startle(f - j)));
	if (jolt > 0 && !['fall', 'sleep'].includes(action)) {
		pose = {...pose, lean: pose.lean - 0.14 * jolt, head: pose.head - 0.18 * jolt, y: pose.y + 0.02 * jolt, rs: pose.rs + 0.7 * jolt, re: pose.re + 0.7 * jolt, ls: pose.ls + 0.5 * jolt, le: pose.le + 0.6 * jolt};
		const own = mine.some((b) => b.expression && b.frame <= f && b.frame >= Math.min(...jolts.filter((j) => j <= f)));
		if (jolt > 0.25 && !own && ['neutral', 'bored', 'happy', 'determined', 'smirk'].includes(expression)) expression = 'surprised';
	}
	const h = hashOf(a.id);
	const period = 100 + (h % 50); // blink every ~3.5-5 s, each actor on its own clock
	// sleepers keep their eyes shut unless something has them wide awake
	const asleep = action === 'sleep' && !['scared', 'surprised'].includes(expression);
	const blink = asleep || (f + h) % period < 4;
	const speak = action === 'talk' ? Math.abs(Math.sin(f * 0.55 + h)) * (0.55 + 0.45 * Math.sin(f * 0.13 + h)) : 0;
	return {x, facing, expression, action, pose: alive(pose, a.id, seated && ['idle', 'sit'].includes(action) ? 'sit' : action, f, f - start, tone), blink, speak, hold, held, asleep, seated};
}

function hashOf(id: string) {
	let h = 7;
	for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973;
	return h;
}

const STILL = ['idle', 'sit', 'talk'];
// Small acting gestures layered onto resting actions, so nobody stands frozen through a line.
// Deltas on top of the current pose; `legs` ones are skipped while sitting.
const GESTURES: {d: Partial<Pose>; legs?: boolean; arms?: boolean}[] = [
	{d: {head: -0.3, lean: -0.03}}, // glance up
	{d: {head: 0.32, lean: 0.05}}, // look down
	{d: {lh: 0.14, rh: -0.14, lk: -0.15, lean: 0.04}, legs: true}, // shift weight
	{d: {rs: 1.7, re: 2.3, head: 0.12}, arms: true}, // hand to chin
	{d: {rs: 2.8, re: 0.8, head: 0.15}, arms: true}, // rub the back of the head
	{d: {lean: 0.12, head: 0.2, y: -0.02}}, // sigh, shoulders drop
	{d: {rs: 0.22, re: 1.3, rf: -0.58, ls: 0.45, le: 1.25, lf: -0.58}, arms: true}, // fold arms (deltas from the resting arms)
	{d: {head: -0.12, lean: -0.08}}, // straighten up, listening
];

/**
 * Life layer: breathing, weight shift, head drift and arm sway on top of every pose, each actor on
 * its own phase so a group never moves in sync. Damped during locomotion, off while falling.
 */
function alive(p: Pose, id: string, action: string, f: number, held: number, tone?: string | null): Pose {
	const h = hashOf(id);
	const ph = (h / 9973) * Math.PI * 2;
	const scared = ['scared', 'nervous', 'tense', 'whispers', 'ominous'].includes(tone ?? '');
	const low = ['sad', 'sighs', 'exhausted'].includes(tone ?? '');
	const amp = action === 'fall' || action === 'sleep' ? 0 : MOVES.includes(action) ? 0.3 : 1;
	const wave = (sec: number, k: number) => Math.sin((f / FPS / sec) * Math.PI * 2 + ph * k);
	const breath = wave(scared ? 1.9 : low ? 4.6 : 3.6, 1) * amp;
	const sway = wave(5.3, 1.7) * amp;
	const o: Pose = {
		...p,
		y: p.y + 0.012 * breath,
		lean: p.lean + 0.025 * breath,
		head: p.head + 0.035 * wave(4.4, 2.3) * amp - 0.015 * breath,
		lh: p.lh + 0.04 * sway,
		rh: p.rh - 0.04 * sway,
		lk: p.lk - 0.08 * Math.max(0, sway),
		rk: p.rk - 0.08 * Math.max(0, -sway),
		ls: p.ls + 0.05 * wave(4.9, 3.1) * amp,
		rs: p.rs + 0.05 * wave(5.7, 4.3) * amp,
	};
	if (action === 'sleep') o.lean = p.lean + 0.03 * Math.sin((f / FPS / 4.2) * Math.PI * 2 + ph);
	// body language from the line's tone
	if (low) [o.lean, o.head, o.y] = [o.lean + 0.1 * amp, o.head + 0.18 * amp, o.y - 0.02 * amp];
	if (scared) {
		const shake = 0.025 * amp * Math.sin(f * 1.9 + ph); // fine tremble
		[o.ls, o.rs, o.head, o.lean] = [o.ls + shake, o.rs - shake, o.head + shake * 0.6, o.lean - 0.04 * amp];
	}
	// a gesture every few seconds while resting (not right after an action change)
	if (STILL.includes(action) && held > 20) {
		const SLOT = 96;
		const slot = Math.floor((f + h) / SLOT);
		const r = (n: number) => {
			const v = Math.sin((slot + h) * 12.9898 + n * 78.233) * 43758.5453;
			return v - Math.floor(v);
		};
		if (r(1) < 0.8) {
			const g = GESTURES[Math.floor(r(2) * GESTURES.length)];
			const len = 44 + r(3) * 24;
			const t = ((f + h) % SLOT - r(4) * (SLOT - len)) / len;
			const skip = (g.legs && action === 'sit') || (g.arms && action === 'talk');
			if (t > 0 && t < 1 && !skip) {
				const e = Math.sin(Math.PI * t) ** 2 * (action === 'sit' ? 0.8 : 1); // ease in, hold, ease out
				for (const [key, v] of Object.entries(g.d) as [keyof Pose, number][]) o[key] += v * e;
			}
		}
	}
	return o;
}
