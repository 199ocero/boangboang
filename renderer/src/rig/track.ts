import type {Beat} from '../schema';
import {FPS} from '../timeline';
import {BLEND, blend, sample, speedOf, thenOf, type Pose} from './actions';

export type ActorStart = {id: string; x: number; facing: 1 | -1; action: string; expression: string};
export type TimedBeat = Beat & {frame: number};
export type ActorState = {x: number; facing: 1 | -1; expression: string; action: string; pose: Pose};

const MOVES = ['walk', 'run'];

/** Replays an actor's beats up to frame `f` (frame-by-frame, so it is a pure function of f). */
export function actorAt(a: ActorStart, beats: TimedBeat[], f: number): ActorState {
	let {x, facing, expression, action} = a;
	let start = -BLEND;
	let prev = action;
	let prevStart = -BLEND;
	let target: number | null = null;
	const mine = beats.filter((b) => b.actor === a.id);
	const set = (name: string, t: number) => {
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
	const pose = blend(sample(prev, f - prevStart), sample(action, f - start), (f - start) / BLEND);
	return {x, facing, expression, action, pose: alive(pose, a.id, action, f)};
}

/**
 * Life layer: breathing, weight shift, head drift and arm sway on top of every pose, each actor on
 * its own phase so a group never moves in sync. Damped during locomotion, off while falling.
 */
function alive(p: Pose, id: string, action: string, f: number): Pose {
	let h = 7;
	for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973;
	const ph = (h / 9973) * Math.PI * 2;
	const amp = action === 'fall' ? 0 : MOVES.includes(action) ? 0.3 : 1;
	const wave = (sec: number, k: number) => Math.sin((f / FPS / sec) * Math.PI * 2 + ph * k);
	const breath = wave(3.6, 1) * amp;
	const sway = wave(5.3, 1.7) * amp;
	return {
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
}
