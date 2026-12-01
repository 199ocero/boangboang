// Action library: keyframed joint angles (radians). Limb angle 0 = hanging straight down,
// positive = swung forward (towards facing). Knees bend backwards, so knees are negative.
export type Pose = {
	lean: number; // torso lean forward
	head: number;
	ls: number; le: number; rs: number; re: number; // shoulders / elbows (l = far side, r = near side)
	lf: number; rf: number; // forearm length 0..1: < 1 when the forearm points at or away from the camera (folded arms)
	lh: number; lk: number; rh: number; rk: number; // hips / knees
	y: number; // hip drop
	rot: number; // whole-body rotation about the feet (falls)
};

// Relaxed stance: soft knees, bent elbows, weight slightly on one leg. Straight limbs read as robotic.
export const BASE: Pose = {lean: 0.03, head: 0.02, ls: -0.08, le: 0.32, rs: 0.1, re: 0.28, lf: 1, rf: 1, lh: 0.08, lk: -0.12, rh: -0.06, rk: -0.16, y: -0.015, rot: 0};

// A key may set its own time (`at`, 0..1 of the action) so moves get timing contrast: slow wind-up,
// fast strike, slow recovery. `snap` makes the segment arriving at this key a fast ease-out (a hit).
type Key = Partial<Pose> & {at?: number; snap?: boolean};
type Action = {frames: number; loop: boolean; keys: Key[]; speed?: number; then?: string};
const k = (p: Key) => p;
// Folded arms seen side-on: elbows by the ribs, forearms across the chest (foreshortened toward the camera).
const FOLD = {rs: 0.3, re: 1.62, rf: 0.42, ls: 0.38, le: 1.55, lf: 0.42};
// Hugging yourself: the same, a little higher and tighter.
const HUG = {rs: 0.45, re: 1.9, rf: 0.36, ls: 0.5, le: 1.85, lf: 0.36};

export const ACTIONS: Record<string, Action> = {
	idle: {frames: 96, loop: true, keys: [k({}), k({y: -0.03, lean: 0.05, lh: 0.12, lk: -0.2, rh: -0.1, rk: -0.1, ls: -0.12, rs: 0.14, head: 0.05})]},
	walk: {
		frames: 26, loop: true, speed: 1.6,
		keys: [
			k({ls: 0.42, le: 0.45, rs: -0.42, re: 0.3, lh: -0.42, rh: 0.45, lk: -0.12, rk: -0.18, lean: 0.08, y: -0.02, head: 0.04}),
			k({ls: 0, le: 0.4, rs: 0, re: 0.35, lh: 0.02, rh: 0.12, lk: -0.75, rk: -0.08, y: 0.03, lean: 0.06, head: 0}),
			k({ls: -0.42, le: 0.3, rs: 0.42, re: 0.45, lh: 0.45, rh: -0.42, lk: -0.18, rk: -0.12, lean: 0.08, y: -0.02, head: 0.04}),
			k({ls: 0, le: 0.35, rs: 0, re: 0.4, lh: 0.12, rh: 0.02, lk: -0.08, rk: -0.75, y: 0.03, lean: 0.06, head: 0}),
		],
	},
	run: {
		frames: 16, loop: true, speed: 4.2,
		keys: [
			k({ls: 1.0, le: 1.5, rs: -0.9, re: 1.4, lh: -0.7, lk: -0.5, rh: 0.9, rk: -0.3, lean: 0.35, y: -0.03, head: 0.1}),
			k({ls: 0, le: 1.5, rs: 0, re: 1.5, lh: 0, lk: -1.6, rh: 0.3, rk: -0.2, y: 0.06, lean: 0.33, head: 0.04}),
			k({ls: -0.9, le: 1.4, rs: 1.0, re: 1.5, lh: 0.9, lk: -0.3, rh: -0.7, rk: -0.5, lean: 0.35, y: -0.03, head: 0.1}),
			k({ls: 0, le: 1.5, rs: 0, re: 1.5, lh: 0.3, lk: -0.2, rh: 0, rk: -1.6, y: 0.06, lean: 0.33, head: 0.04}),
		],
	},
	talk: {
		frames: 52, loop: true,
		keys: [
			k({rs: 0.5, re: 1.1, head: 0.06, lean: 0.05}),
			k({rs: 0.85, re: 0.55, ls: 0.2, le: 0.7, head: -0.03}),
			k({rs: 0.4, re: 1.35, ls: 0.35, le: 0.95, head: 0.05, lean: 0.07}),
			k({rs: 0.7, re: 0.8, head: -0.02}),
		],
	},
	point: {frames: 16, loop: false, keys: [k({}), k({at: 0.35, rs: -0.15, re: 0.9, lean: -0.04}), k({at: 0.6, snap: true, rs: 1.62, re: 0, lean: 0.08, head: 0.06}), k({at: 1, rs: 1.52, re: 0.05, lean: 0.05, head: 0.05})]},
	stack_shelf: {frames: 44, loop: true, keys: [k({rs: 1.0, re: 1.2, ls: 0.9, le: 1.3, lean: 0.25, y: -0.05}), k({rs: 1.9, re: 0.25, ls: 1.8, le: 0.3, lean: 0})]},
	turn_scared: {
		frames: 12, loop: false,
		keys: [k({}), k({at: 0.45, snap: true, lean: -0.32, ls: 2.4, le: 1.15, rs: 2.2, re: 1.25, lh: -0.3, rh: 0.2, lk: -0.2, head: -0.16, y: -0.05}), k({at: 1, lean: -0.24, ls: 2.25, le: 1.25, rs: 2.05, re: 1.3, lh: -0.22, rh: 0.14, head: -0.1, y: -0.03})],
	},
	cower: {
		frames: 14, loop: false,
		keys: [k({}), k({at: 0.6, snap: true, y: -0.46, lean: 0.6, lh: 1.3, lk: -2.15, rh: 1.1, rk: -1.95, ls: 2.75, le: 1.95, rs: 2.55, re: 2.05, head: 0.34}), k({at: 1, y: -0.42, lean: 0.55, lh: 1.25, lk: -2.1, rh: 1.05, rk: -1.9, ls: 2.7, le: 1.9, rs: 2.5, re: 2.0, head: 0.3})],
	},
	fall: {
		frames: 24, loop: false,
		keys: [
			k({}),
			k({at: 0.25, rot: -0.08, lean: -0.12, ls: 0.6, rs: 0.5, head: 0.1}), // stumble
			k({at: 0.55, rot: 0.75, ls: 1.6, rs: 1.4, lh: 0.35, head: -0.1}),
			k({at: 0.78, snap: true, rot: 1.58, ls: 2.95, le: 0.15, rs: 2.7, re: 0.3, lh: 0.45, rh: 0.2, lk: -0.3, head: -0.2}), // impact
			k({at: 0.88, rot: 1.47, ls: 2.75, le: 0.3, rs: 2.5, re: 0.45, lh: 0.6, rh: 0.35, lk: -0.45}), // bounce
			k({at: 1, rot: 1.54, ls: 3.0, le: 0.15, rs: 2.75, re: 0.3, lh: 0.4, rh: 0.15, lk: -0.3}),
		],
	},
	sit: {
		frames: 16, loop: false,
		keys: [k({}), k({at: 0.7, y: -0.53, lh: 1.6, lk: -1.6, rh: 1.48, rk: -1.48, rs: 0.6, re: 0.9, ls: 0.5, le: 0.9, lean: 0.12}), k({at: 1, y: -0.5, lh: 1.57, lk: -1.57, rh: 1.45, rk: -1.45, rs: 0.6, re: 0.9, ls: 0.5, le: 0.9, lean: 0.05})],
	},
	punch: {
		frames: 22, loop: false, then: 'idle',
		keys: [
			k({}),
			k({at: 0.38, rs: -0.7, re: 2.3, ls: 0.5, le: 1.6, lean: -0.14, y: -0.05, lk: -0.3, rk: -0.25, head: 0.06}), // wind-up
			k({at: 0.5, snap: true, rs: 1.6, re: 0.02, ls: -0.35, le: 1.9, lean: 0.38, lh: -0.38, lk: -0.18, rh: 0.6, rk: -0.5, y: -0.09, head: 0.18}), // strike
			k({at: 0.66, rs: 1.5, re: 0.12, ls: -0.3, le: 1.85, lean: 0.34, lh: -0.34, lk: -0.18, rh: 0.55, rk: -0.45, y: -0.08, head: 0.15}),
			k({at: 1}), // recover
		],
	},
	sword_slash: {
		frames: 26, loop: false, then: 'idle',
		keys: [
			k({}),
			k({at: 0.32, rs: 2.95, re: 0.35, ls: 0.4, le: 1.2, lean: -0.18, y: -0.04, lk: -0.25, head: -0.05}),
			k({at: 0.42, snap: true, rs: 0.45, re: 0.08, ls: -0.3, lean: 0.42, lh: -0.45, rh: 0.6, lk: -0.35, rk: -0.2, y: -0.1, head: 0.15}),
			k({at: 0.6, rs: 0.3, re: 0.1, lean: 0.38, lh: -0.42, rh: 0.55, lk: -0.32, y: -0.09, head: 0.12}),
			k({at: 1}),
		],
	},
	cast: {frames: 30, loop: true, keys: [k({rs: 1.4, re: 0.2, ls: 1.3, le: 0.25, lean: -0.05, head: -0.04}), k({rs: 1.6, re: 0.1, ls: 1.5, le: 0.15, lean: -0.08, y: 0.03, head: -0.08})]},
	level_up_pose: {
		frames: 20, loop: false,
		keys: [k({}), k({at: 0.35, y: -0.14, lk: -0.5, rk: -0.45, lh: 0.3, rh: 0.25, lean: 0.2, rs: 0.3, re: 1.6, ls: -0.3, le: 0.8}), k({at: 0.55, snap: true, rs: 2.95, re: 0.08, ls: -0.7, le: 0.9, head: -0.2, y: 0.08, lean: -0.08}), k({at: 1, rs: 2.85, re: 0.1, ls: -0.6, le: 0.8, head: -0.15, y: 0.04})],
	},
	// Everyday acting, so a character can perform what the narration says. Arm angles for "hand to ear"
	// and "arms crossed" were solved for the flat rig's proportions (Person.tsx).
	look_around: {frames: 150, loop: true, keys: [k({head: -0.28, lean: -0.04}), k({head: 0.18}), k({head: -0.08, lean: 0.05}), k({head: 0.3, lean: 0.02})]},
	listen: {frames: 90, loop: true, keys: [k({lean: 0.22, head: 0.08, rs: 2.5, re: 2.0, ls: 0.3, le: 0.5}), k({lean: 0.26, head: 0.14, rs: 2.45, re: 2.05, ls: 0.32, le: 0.55})]},
	phone: {frames: 70, loop: true, keys: [k({rs: 2.1, re: 2.25, head: 0.06, ls: 0.15, le: 0.6}), k({rs: 2.06, re: 2.3, head: -0.04, ls: 0.2, le: 0.7, lean: 0.04})]},
	knock: {frames: 12, loop: true, keys: [k({rs: 1.4, re: 1.2, lean: 0.08, head: 0.04}), k({at: 0.5, snap: true, rs: 1.58, re: 0.65, lean: 0.12, head: 0.06})]},
	push: {
		frames: 40, loop: true,
		keys: [k({lean: 0.5, y: -0.06, rs: 1.45, re: 0.15, ls: 1.35, le: 0.2, lh: -0.55, lk: -0.2, rh: 0.45, rk: -0.35, head: -0.1}), k({lean: 0.58, y: -0.09, rs: 1.4, re: 0.3, ls: 1.3, le: 0.35, lh: -0.62, lk: -0.15, rh: 0.5, rk: -0.45, head: -0.05})],
	},
	pick_up: {
		frames: 36, loop: false, then: 'idle',
		keys: [k({}), k({at: 0.45, lean: 1.1, y: -0.12, lh: 0.55, rh: 0.5, lk: -0.7, rk: -0.7, rs: 0.9, re: 0.2, ls: 0.8, le: 0.2, head: 0.2}), k({at: 0.65, lean: 1.05, y: -0.12, lh: 0.55, rh: 0.5, lk: -0.7, rk: -0.7, rs: 1.0, re: 0.6, ls: 0.9, le: 0.6, head: 0.15}), k({at: 1, rs: 0.7, re: 1.3, ls: 0.6, le: 1.3})],
	},
	peek: {frames: 80, loop: true, keys: [k({lean: 0.3, head: -0.05, y: -0.04, rs: 0.6, re: 1.2, ls: 0.4, le: 1.0}), k({lean: 0.34, head: -0.02, y: -0.05, rs: 0.62, re: 1.15, ls: 0.42, le: 1.05})]},
	crouch: {frames: 14, loop: false, keys: [k({}), k({at: 1, y: -0.38, lh: 1.25, lk: -2.0, rh: 0.55, rk: -1.5, lean: 0.4, rs: 0.9, re: 0.9, ls: 0.6, le: 1.1, head: -0.2})]},
	hands_on_head: {frames: 16, loop: false, keys: [k({}), k({at: 1, rs: 2.9, re: 2.2, ls: 2.8, le: 2.3, head: 0.3, lean: 0.12})]},
	arms_crossed: {frames: 12, loop: false, keys: [k({}), k({at: 1, ...FOLD, head: -0.05, lean: -0.02})]},
	shiver: {frames: 4, loop: true, keys: [k({...HUG, lean: 0.12, head: 0.15, y: -0.02}), k({...HUG, rs: HUG.rs + 0.05, ls: HUG.ls + 0.05, lean: 0.14, head: 0.18, y: -0.025})]},
	nod: {frames: 26, loop: false, then: 'idle', keys: [k({}), k({at: 0.3, head: 0.35}), k({at: 0.55, head: -0.02}), k({at: 0.8, head: 0.3}), k({at: 1})]},
	wave: {frames: 14, loop: true, keys: [k({rs: 2.7, re: 0.5}), k({rs: 2.6, re: 1.2})]},
	write: {frames: 20, loop: true, keys: [k({rs: 1.0, re: 1.0, head: 0.35, lean: 0.2}), k({rs: 1.05, re: 0.85, head: 0.36, lean: 0.2})]},
	type: {frames: 8, loop: true, keys: [k({rs: 1.1, re: 0.8, ls: 1.0, le: 0.85, head: 0.2, lean: 0.1}), k({rs: 1.05, re: 0.9, ls: 1.05, le: 0.8, head: 0.2, lean: 0.1})]},
	drink: {frames: 60, loop: true, keys: [k({rs: 2.0, re: 2.6, head: -0.3}), k({rs: 2.1, re: 2.55, head: -0.36})]},
	search: {frames: 24, loop: true, keys: [k({lean: 0.7, y: -0.06, lk: -0.3, rk: -0.3, rs: 0.9, re: 0.4, ls: 0.6, le: 0.6, head: 0.3}), k({lean: 0.7, y: -0.06, lk: -0.3, rk: -0.3, rs: 0.6, re: 0.6, ls: 0.9, le: 0.4, head: 0.32})]},
	// on the back, arms resting along the body, near hand on the belly, one knee soft, head sunk in the pillow
	// hands: taking keys off a hook, handing something over, checking a drip
	reach: {frames: 16, loop: false, keys: [k({}), k({at: 1, rs: 1.35, re: 0.25, lean: 0.1, head: 0.04, ls: 0.2, le: 0.5})]},
	// holding something against the chest with the near hand (a box, a jug, an IV bag); far arm relaxed
	carry: {frames: 12, loop: false, keys: [k({}), k({at: 1, rs: 0.55, re: 1.75, rf: 0.7, ls: 0.4, le: 1.6, lf: 0.7, lean: -0.02})]},
	// looking at something in the hand: a phone screen, a note, a badge
	read: {frames: 14, loop: false, keys: [k({}), k({at: 1, rs: 0.75, re: 1.55, head: 0.32, lean: 0.06, ls: 0.3, le: 0.8})]},
	// near wrist raised, head down to it, far fingers tapping the watch face
	check_watch: {frames: 18, loop: true, keys: [k({rs: 0.55, re: 1.75, rf: 0.8, ls: 0.75, le: 1.5, head: 0.3, lean: 0.04}), k({rs: 0.55, re: 1.75, rf: 0.8, ls: 0.85, le: 1.65, head: 0.32, lean: 0.04})]},
	sleep: {frames: 24, loop: false, keys: [k({}), k({at: 1, rot: 1.57, ls: 0.04, le: 0.08, rs: 0.1, re: 0.22, lh: 0.02, lk: -0.04, rh: 0.12, rk: -0.22, head: -0.12})]},
};

const ease = (t: number) => 0.5 - Math.cos(Math.PI * t) / 2;
const snap = (t: number) => 1 - (1 - t) ** 4; // fast out, long settle: strikes
const back = (t: number) => 1 + 2.1 * (t - 1) ** 3 + 1.1 * (t - 1) ** 2; // ~4% overshoot, then settles
const mixPose = (a: Pose, b: Pose, t: number): Pose => {
	const o = {} as Pose;
	for (const key of Object.keys(a) as (keyof Pose)[]) o[key] = a[key] + (b[key] - a[key]) * t;
	return o;
};
const toPose = ({at: _at, snap: _snap, ...p}: Key): Pose => ({...BASE, ...p});

function raw(a: Action, f: number): Pose {
	const n = a.keys.length;
	const times = a.keys.map((key, i) => key.at ?? (a.loop ? i / n : i / (n - 1)));
	let u = Math.max(f, 0) / a.frames;
	if (a.loop) u %= 1;
	else if (u >= 1) return toPose(a.keys[n - 1]);
	let i = 0;
	while (i + 1 < n && times[i + 1] <= u) i++;
	const j = a.loop ? (i + 1) % n : Math.min(i + 1, n - 1);
	const t1 = j === 0 ? 1 : times[j]; // loops wrap back to key 0 at the end of the cycle
	const t = t1 > times[i] ? (u - times[i]) / (t1 - times[i]) : 1;
	return mixPose(toPose(a.keys[i]), toPose(a.keys[j]), a.keys[j].snap ? snap(t) : ease(t));
}

const LAG = 2; // frames the head trails the body: follow-through instead of moving as one block
const ELBOW_LAG = 0.3; // elbows trail only partly: a full lag folds the arm mid-strike (fist flies to the face)

/** Pose of `name`, `f` frames after it started. Non-looping actions hold their last key. */
export function sample(name: string, f: number): Pose {
	const a = ACTIONS[name] ?? ACTIONS.idle;
	const p = raw(a, f);
	const lag = raw(a, f - LAG);
	const trail = (k: 'le' | 're') => p[k] + (lag[k] - p[k]) * ELBOW_LAG;
	return {...p, head: lag.head, le: trail('le'), re: trail('re')};
}

export const BLEND = 9;
export const blend = (from: Pose, to: Pose, t: number) => mixPose(from, to, back(Math.min(Math.max(t, 0), 1)));
export const speedOf = (name: string) => ACTIONS[name]?.speed ?? 0;
/** One-shot that hands over to another action when it ends (e.g. punch → idle). */
export const thenOf = (name: string) => {
	const a = ACTIONS[name];
	return a?.then ? {next: a.then, after: a.frames} : null;
};
