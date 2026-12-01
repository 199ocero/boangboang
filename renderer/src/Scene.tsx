import {useThree} from '@react-three/fiber';
import {ThreeCanvas} from '@remotion/three';
import React, {useLayoutEffect} from 'react';
import {AbsoluteFill, Audio, Sequence, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {Color, PerspectiveCamera, Quaternion, Vector3} from 'three';
import {Avatar, CLOSEUP, HEAD_Y, rotFor} from './rig/StickAvatar';
import {actorAt, type ActorState, type TimedBeat} from './rig/track';
import type {CastMember} from './schema';
import type {TimedScene} from './timeline';
import {CardView} from './ui/Card';
import {Captions} from './ui/Captions';
import {SystemWindow} from './ui/SystemWindow';
import {Cinematic} from './world/Cinematic';
import {Prop} from './world/props';
import {SETS} from './world/sets';
import {rand, type V3} from './world/three';

const CHEST = 1.6;
type Cam = {pos: V3; target: V3; fov: number};
const ease = (t: number) => 0.5 - Math.cos(Math.PI * Math.min(Math.max(t, 0), 1)) / 2;

/** Slow handheld drift (sum of sines: smooth and deterministic). */
const sway = (f: number, a: number) => new Vector3(Math.sin(f * 0.031) + 0.5 * Math.sin(f * 0.077), Math.sin(f * 0.023 + 1) + 0.4 * Math.sin(f * 0.061), 0).multiplyScalar(a);

/** Cinematic camera for a shot: framing from `kind`, movement from `camera`, all a pure function of the frame. */
function cameraAt(t: TimedScene, f: number, focus?: ActorState): Cam {
	const {kind, camera} = t.scene;
	const p = ease(f / t.frames);
	if (kind === 'closeup' && focus) {
		const ry = rotFor(focus.facing);
		const dir = new Vector3(Math.sin(ry), 0, Math.cos(ry) + 0.9).normalize();
		const dist = CLOSEUP * (camera === 'slow_push' ? 3.4 - 0.7 * p : camera === 'zoom_out' ? 2.7 + 0.9 * p : 3.1);
		const head = new Vector3(focus.x, HEAD_Y - 0.1, 0);
		const orbit = camera === 'orbit' ? (p - 0.5) * 0.6 : 0;
		dir.applyAxisAngle(new Vector3(0, 1, 0), orbit);
		const pos = head.clone().addScaledVector(dir, dist).add(new Vector3(0, 0.15, 0)).add(sway(f, 0.025));
		return {pos: pos.toArray() as V3, target: head.toArray() as V3, fov: 30};
	}
	let dist = 11;
	let cx = 0;
	let angle = 0;
	if (camera === 'slow_push') dist = 11 - 2 * p;
	if (camera === 'zoom_out') dist = 8.5 + 3 * p;
	if (camera === 'pan_left') cx = 1.6 - 3.2 * p;
	if (camera === 'pan_right') cx = -1.6 + 3.2 * p;
	if (camera === 'orbit') angle = (p - 0.5) * 0.7;
	const target: V3 = [cx, 1.45, 0];
	dist *= 0.75; // stick figures are thin: frame them closer so they fill about half the height
	const pos = new Vector3(cx + Math.sin(angle) * dist, 2.3, Math.cos(angle) * dist).add(sway(f, camera === 'static' ? 0 : 0.06)); // still shots stay locked so the background blur stays clean
	return {pos: pos.toArray() as V3, target, fov: 34};
}

const CameraRig: React.FC<{cam: Cam}> = ({cam}) => {
	const {camera} = useThree();
	// layout effect: runs before @remotion/three renders the frame
	useLayoutEffect(() => {
		const c = camera as PerspectiveCamera;
		c.position.set(...cam.pos);
		c.fov = cam.fov;
		c.near = 0.1;
		c.far = 200;
		c.lookAt(...cam.target);
		c.updateProjectionMatrix();
	});
	return null;
};

/** World position → screen pixels, for HTML overlays such as damage numbers. */
function toScreen(cam: Cam, p: V3) {
	const c = new PerspectiveCamera(cam.fov, 16 / 9, 0.1, 200);
	c.position.set(...cam.pos);
	c.lookAt(...cam.target);
	c.updateMatrixWorld();
	const v = new Vector3(...p).project(c);
	return [(v.x + 1) * 960, (1 - v.y) * 540];
}

/** three.js effects anchored to an actor (or the frame centre). */
const WorldFx: React.FC<{b: TimedBeat; f: number; at: ActorState | undefined; seed: number}> = ({b, f, at, seed}) => {
	const t = (f - b.frame) / 30;
	if (t < 0) return null;
	const ox = at?.x ?? 0;
	const facing = at?.facing ?? 1;
	if (b.fx === 'particles' && t < 1.6)
		return (
			<group position={[ox, CHEST + 0.3, 0.3]}>
				{t < 0.22 && (
					<mesh position={[-facing * 0.2, 0.25, 0.2]} rotation={[0, 0, 0]}>
						<torusGeometry args={[0.15 + t * 3.2, 0.025 * (1 - t / 0.22) + 0.004, 8, 48]} />
						<meshBasicMaterial color={new Color('#ffffff').multiplyScalar(2.5)} toneMapped={false} transparent opacity={1 - t / 0.22} />
					</mesh>
				)}
				{Array.from({length: 16}, (_, i) => {
					// glowing sparks: air drag + gravity (closed form, so it stays a pure function of the frame)
					const r = (n: number) => rand(seed + i * n);
					const a = r(1) * Math.PI * 2;
					const v = 2.5 + r(7) * 5;
					const [vx0, vy0, vz0] = [Math.cos(a) * v * 0.6 - facing * 2.2, Math.abs(Math.sin(a)) * v * 0.7 + 0.8, (r(3) - 0.4) * 2]; // sprays away from the hit
					const kd = 2.4, g = 9.8;
					const decay = Math.exp(-kd * t);
					let y = ((vy0 + g / kd) / kd) * (1 - decay) - (g / kd) * t;
					let vel = new Vector3(vx0 * decay, (vy0 + g / kd) * decay - g / kd, vz0 * decay);
					const landed = y < -CHEST - 0.27;
					if (landed) [y, vel] = [-CHEST - 0.27, new Vector3(vx0, 0, vz0)]; // lands and lies flat
					const speed = landed ? 0 : vel.length();
					const size = 0.012 + r(5) * 0.018;
					const life = 0.5 + r(9) * 0.6;
					const fade = Math.min(1, Math.max(0, (life - t) / 0.4));
					if (fade <= 0) return null;
					const q = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), vel.normalize());
					return (
						<mesh key={i} position={[(vx0 / kd) * (1 - decay), y, (vz0 / kd) * (1 - decay)]} quaternion={q} scale={[1, 1 + speed * 0.35, 1]}>
							<capsuleGeometry args={[size, size * 1.5, 3, 8]} />
							<meshBasicMaterial color={new Color(['#fff3d6', '#ffc46b', '#ff8a3c'][i % 3]).multiplyScalar(2.2)} toneMapped={false} transparent opacity={fade} />
						</mesh>
					);
				})}
			</group>
		);
	if (b.fx === 'blood')
		return (
			<group position={[ox, HEAD_Y - 0.1, 0.25]}>
				{Array.from({length: 14}, (_, i) => {
					const r = (n: number) => rand(seed + 5 + i * n);
					const a = r(1) * Math.PI;
					const v = 1.5 + r(7) * 3.5;
					const [vx0, vy0, vz0] = [-facing * (1.2 + Math.cos(a) * v * 0.5), Math.sin(a) * v * 0.8, (r(3) - 0.5) * 1.6];
					const kd = 1.6, g = 9.8;
					const hit = HEAD_Y - 0.1; // drop height to the floor
					const flight = (tt: number) => ((vy0 + g / kd) / kd) * (1 - Math.exp(-kd * tt)) - (g / kd) * tt;
					let land = 0;
					while (land < 3 && flight(land) > -hit) land += 1 / 60; // time to reach the floor
					const tt = Math.min(t, land);
					const d = 1 - Math.exp(-kd * tt);
					const pos: V3 = [(vx0 / kd) * d, flight(tt), (vz0 / kd) * d];
					const red = new Color('#c4121c').multiplyScalar(1.3);
					if (t < land)
						return (
							<mesh key={i} position={pos}>
								<sphereGeometry args={[0.018 + r(5) * 0.022, 8, 6]} />
								<meshBasicMaterial color={red} toneMapped={false} />
							</mesh>
						);
					// splat on the floor: spreads over a few frames, then stays for the rest of the scene
					const size = (0.05 + r(5) * 0.08) * Math.min(1, (t - land) * 12);
					return (
						<mesh key={i} position={[pos[0], -hit + 0.006, pos[2]]} rotation={[-Math.PI / 2, 0, r(11) * 6]} scale={[1, 0.6, 1]}>
							<circleGeometry args={[size, 14]} />
							<meshBasicMaterial color={new Color('#8a0d14')} toneMapped={false} />
						</mesh>
					);
				})}
			</group>
		);
	if (b.fx === 'slash' && t < 0.4)
		return (
			<mesh position={[ox + facing * 0.9, CHEST + 0.1, 0.5]} rotation={[0, 0, facing === 1 ? -0.9 : Math.PI - 1.2]}>
				<torusGeometry args={[1.2, 0.06, 8, 48, interpolate(t, [0, 0.12], [0.3, 2.3], {extrapolateRight: 'clamp'})]} />
				<meshStandardMaterial color="#ffffff" emissive="#cfefff" emissiveIntensity={4} transparent opacity={1 - t / 0.4} />
			</mesh>
		);
	if (b.fx === 'aura' && t < 2.6) {
		const fade = Math.min(1, (2.6 - t) * 2, t * 4);
		return (
			<group position={[ox, 0, 0]}>
				{[0, 1, 2].map((i) => {
					const q = (t * 1.1 + i / 3) % 1;
					return (
						<mesh key={i} position={[0, 0.05 + q * 2.6, 0]} rotation={[-Math.PI / 2, 0, 0]}>
							<torusGeometry args={[0.9 - q * 0.3, 0.04, 8, 40]} />
							<meshStandardMaterial color="#f2c94c" emissive="#f2c94c" emissiveIntensity={4} transparent opacity={(1 - q) * fade} />
						</mesh>
					);
				})}
				<pointLight position={[0, 1.5, 0.8]} intensity={12 * fade} distance={6} color="#f2c94c" />
			</group>
		);
	}
	return null;
};

export const SceneView: React.FC<{t: TimedScene; cast: CastMember[]}> = ({t, cast}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = t.scene;
	const beats: TimedBeat[] = s.beats.map((b) => ({...b, frame: t.words[Math.min(b.word, t.words.length - 1)] ?? 0}));
	const states = s.actors.map((a) => ({a, st: actorAt(a as never, beats, f), trail: Array.from({length: 20}, (_, i) => actorAt(a as never, beats, f - (i + 1) / 4).pose)}));
	const byId = Object.fromEntries(states.map(({a, st}) => [a.id, st]));
	const cam = cameraAt(t, f, byId[s.focus ?? s.actors[0]?.id ?? '']);
	const Set = SETS[s.set] ?? SETS.supermarket_aisle;

	// shake + flash are screen-space
	// shake: a decaying oscillation (smooth jolt + settle), not per-frame random jitter
	let shake = 0;
	let sd = 0;
	let flash = 0;
	for (const b of beats) {
		const d = f - b.frame;
		if (b.fx === 'shake' && d >= 0 && d < 30 && Math.exp(-d / 6) > shake) [shake, sd] = [Math.exp(-d / 6), d];
		if (b.fx === 'flash' && d >= 0 && d < 10) flash = Math.max(flash, 1 - d / 10);
	}
	const sx = shake * 22 * Math.sin(sd * 2.1 + 0.6);
	const sy = shake * 14 * Math.cos(sd * 2.9);

	return (
		<AbsoluteFill>
			<AbsoluteFill style={{transform: `translate(${sx}px, ${sy}px) scale(${1 + 0.045 * shake})`}}>
				{s.kind === 'card' && s.card ? (
					<CardView card={s.card} />
				) : (
					<ThreeCanvas width={1920} height={1080} dpr={1} shadows="percentage" flat gl={{antialias: false, stencil: false}} camera={{fov: 32, position: [0, 3.3, 13], near: 0.1, far: 200}}>
						<CameraRig cam={cam} />
						<Set frame={f} />
						{s.props.map((p, i) => (
							<Prop key={i} kind={p.kind} x={p.x} frame={f} />
						))}
						{states.map(({a, st, trail}) => {
							const c = cast.find((m) => m.id === a.id) ?? {id: a.id, name: a.id, hat: 'none', color: '#777777', skin: 'normal'};
							return <Avatar key={a.id} cast={c} pose={st.pose} x={st.x} facing={st.facing} expression={st.expression} sword={st.action === 'sword_slash'} trail={trail} />;
						})}
						{beats.map((b, i) => b.fx && <WorldFx key={i} b={b} f={f} at={b.actor ? byId[b.actor] : undefined} seed={i * 31 + 7} />)}
						<Cinematic />
					</ThreeCanvas>
				)}
				{s.kind === 'wide' &&
					states.map(({a, st}) => {
						const c = cast.find((m) => m.id === a.id);
						if (!c) return null;
						const [x, y] = toScreen(cam, [st.x, HEAD_Y + 0.62 + st.pose.y, 0]);
						return (
							<div key={a.id} style={{position: 'absolute', left: x, top: y, transform: 'translate(-50%,-50%)', font: '700 56px "DIN Condensed", Impact, sans-serif', letterSpacing: 7, color: c.color, textShadow: `0 0 14px ${c.color}99, 0 2px 0 #000`, whiteSpace: 'nowrap', opacity: st.pose.rot > 0.6 ? 0 : 1}}>
								{c.name.toUpperCase()}
							</div>
						);
					})}
				{beats.map((b, i) => {
					if (b.fx !== 'damage_number' || f < b.frame || f > b.frame + 40) return null;
					const at = b.actor ? byId[b.actor] : undefined;
					const [x, y] = toScreen(cam, [at?.x ?? 0, HEAD_Y + 0.7, 0]);
					const d = f - b.frame;
					return (
						<div key={i} style={{position: 'absolute', left: x, top: y - d * 2.5, transform: 'translate(-50%,-50%)', font: '900 80px "Arial Black", sans-serif', color: '#ff5a4a', WebkitTextStroke: '6px #2a1410', paintOrder: 'stroke', opacity: 1 - d / 40}}>
							-{b.system?.value ?? Math.round(10 + rand(i) * 90)}
						</div>
					);
				})}
			</AbsoluteFill>
						{beats.map((b, i) =>
				b.system ? (
					<Sequence key={i} from={b.frame} durationInFrames={Math.round(fps * 2.6)} layout="none">
						<SystemWindow event={b.system} />
					</Sequence>
				) : null,
			)}
			<AbsoluteFill style={{background: '#fff', opacity: flash}} />
			<Captions narration={s.narration} words={t.words} />
			{beats.map((b, i) =>
				b.sfx_file ? (
					<Sequence key={i} from={b.frame} layout="none">
						<Audio src={staticFile(b.sfx_file)} volume={0.32} />
					</Sequence>
				) : null,
			)}
		</AbsoluteFill>
	);
};
