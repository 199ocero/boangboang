// Glowing stick figure: flat circle head with a painted face, limbs as thick round-capped lines,
// far-side limbs drawn darker for depth. Unlit and over-bright (HDR), so the bloom pass gives the
// halo and the figure stays bright however dark the set is. Drop-in for Avatar.tsx: same props/Pose.
import React, {useEffect} from 'react';
import {AdditiveBlending, BufferAttribute, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, Color, ConeGeometry, CylinderGeometry, SphereGeometry, TubeGeometry, Vector3, type Texture} from 'three';
import type {CastMember} from '../schema';
import type {Pose} from './actions';
import {sphereFace} from './face';
export {rotFor} from './Avatar';

const BODY: Record<string, string> = {zombie: '#8fb36f', god: '#ffd45e'}; // skins override the cast colour
const LINE = 0.07; // limb thickness (radius)
const HIP_Y = 1.12;
const LEG = 0.56; // each leg segment
const TORSO = 0.78;
const ARM = 0.42; // each arm segment
const SHOULDER = TORSO - 0.08;
const HEAD_R = 0.3;
const HEAD_C = HEAD_R + 0.02; // head centre above the top of the torso
export const HEAD_Y = HIP_Y + TORSO + HEAD_C;
export const CLOSEUP = 1; // closeup camera distance factor (head ≈ the blocky one)

const WHITE = new Color('#ffffff');
/** HDR colour: lifted toward white, then pushed past 1.0 so bloom picks it up. */
const glow = (hex: string, k: number) => new Color(hex).lerp(WHITE, 0.2).multiplyScalar(k);

const cache = new Map<string, BufferGeometry>();
const memo = (key: string, make: () => BufferGeometry) => cache.get(key) ?? cache.set(key, make()).get(key)!;
const line = (l: number) => memo(`l${l}`, () => new CapsuleGeometry(LINE, l, 4, 12));

type V3 = [number, number, number];

// Every joint hinges about the avatar's local x axis, so forward kinematics is 2D in (y, z).
const rx = ([y, z]: [number, number], a: number): [number, number] => [y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
const add = (a: [number, number], b: [number, number]): [number, number] => [a[0] + b[0], a[1] + b[1]];
/** A point given in the torso frame, mapped to the avatar's local frame (mirrors the group nesting below). */
const fromTorso = (p: Pose, side: number, q: [number, number]) => {
	const [y, z] = rx(add(rx(q, p.lean), [HIP_Y + p.y, 0]), -p.rot);
	return new Vector3(side * 0.05, y, z);
};
function fist(p: Pose, side: 1 | -1): Vector3 {
	const [s, e] = side === 1 ? [p.rs, p.re] : [p.ls, p.le];
	return fromTorso(p, side, add(add([SHOULDER, 0], rx([-ARM, 0], -s)), rx([-ARM, 0], -s - e)));
}
/** Foot position in the avatar's local frame (legs hang from the hips, outside the lean group). */
function foot(p: Pose, side: 1 | -1): Vector3 {
	const [h, k] = side === 1 ? [p.rh, p.rk] : [p.lh, p.lk];
	const [y, z] = rx(add(add(rx([-LEG, 0], -h), rx([-LEG, 0], -h - k)), [HIP_Y + p.y, 0]), -p.rot);
	return new Vector3(side * 0.04, y, z);
}

/** Smear arc geometry: a tube along the fist's path that tapers from the fist to a thin tail and fades out. */
function arcGeometry(pts: Vector3[]) {
	const curve = new CatmullRomCurve3(pts, false, 'centripetal'); // centripetal: no loops or overshoot on sharp turns
	const seg = 48, rad = 8;
	const geo = new TubeGeometry(curve, seg, 1, rad, false);
	const pos = geo.attributes.position;
	const col = new Float32Array(pos.count * 3);
	for (let i = 0; i <= seg; i++) {
		const u = i / seg; // 0 at the fist, 1 at the tail
		const c = curve.getPointAt(u);
		const r = 0.03 * (1 - u) ** 0.6; // thick at the fist, pointed tail
		const b = 2.2 * (1 - u) ** 1.3; // additive blending: darker = more transparent, so the tail fades away
		for (let j = 0; j <= rad; j++) {
			const k = i * (rad + 1) + j;
			pos.setXYZ(k, c.x + (pos.getX(k) - c.x) * r, c.y + (pos.getY(k) - c.y) * r, c.z + (pos.getZ(k) - c.z) * r);
			col.set([b, b, b], k * 3);
		}
	}
	geo.setAttribute('color', new BufferAttribute(col, 3));
	return geo;
}

/** Motion arc: a smooth glowing swoosh along a hand's or foot's path over the last few frames, drawn only
 * when it moves fast (talking, walking and idle stay under `min` metres per 5 frames). */
const Arc: React.FC<{pts: Vector3[]; min: number}> = ({pts, min}) => {
	let len = 0;
	for (let i = 1; i < pts.length; i++) len += pts[i].distanceTo(pts[i - 1]);
	const geo = len < min ? null : arcGeometry(pts);
	useEffect(() => () => geo?.dispose(), [geo]); // a new arc every frame: free the old one's GPU buffers
	if (!geo) return null;
	return (
		<mesh geometry={geo}>
			<meshBasicMaterial vertexColors blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false} opacity={Math.min(1, (len - min) * 2)} />
		</mesh>
	);
};
const Flat: React.FC<{p?: V3; r?: V3; s?: V3; geo: BufferGeometry; color: Color; map?: Texture}> = ({p, r, s, geo, color, map}) => (
	<mesh geometry={geo} position={p} rotation={r} scale={s} castShadow>
		<meshBasicMaterial color={color} map={map} toneMapped={false} />
	</mesh>
);

/** Two-segment limb drawn as lines; capsule caps make the round joints. `end` sits at the tip. */
const Limb: React.FC<{x: number; y: number; a: number; b: number; l: number; color: Color; end?: React.ReactNode}> = ({x, y, a, b, l, color, end}) => (
	<group position={[x, y, 0]} rotation={[-a, 0, 0]}>
		<Flat p={[0, -l / 2, 0]} geo={line(l)} color={color} />
		<group position={[0, -l, 0]} rotation={[-b, 0, 0]}>
			<Flat p={[0, -l / 2, 0]} geo={line(l)} color={color} />
			{end && <group position={[0, -l, 0]}>{end}</group>}
		</group>
	</group>
);

const Hat: React.FC<{hat: string; color: Color}> = ({hat, color}) => {
	const top = HEAD_C + HEAD_R;
	if (hat === 'cap')
		return (
			<group position={[0, top - 0.1, 0]}>
				<Flat s={[1, 0.55, 1]} geo={memo('cap', () => new SphereGeometry(0.31, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2))} color={color} />
				<Flat p={[0, 0.01, 0.26]} s={[1, 0.15, 1]} geo={memo('brim', () => new CylinderGeometry(0.2, 0.2, 0.1, 24, 1, false, -Math.PI / 2, Math.PI))} color={color} />
			</group>
		);
	if (hat === 'helmet') return <Flat p={[0, top - 0.16, 0]} s={[1, 0.8, 1]} geo={memo('helmet', () => new SphereGeometry(0.34, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2))} color={color} />;
	if (hat === 'crown') {
		const gold = glow('#e7b93b', 1.4);
		return (
			<group position={[0, top - 0.02, 0]}>
				<Flat geo={memo('crown', () => new CylinderGeometry(0.17, 0.17, 0.1, 24))} color={gold} />
				{[0, 1, 2, 3, 4].map((i) => (
					<Flat key={i} p={[Math.sin((i / 5) * Math.PI * 2) * 0.15, 0.09, Math.cos((i / 5) * Math.PI * 2) * 0.15]} geo={memo('spike', () => new ConeGeometry(0.04, 0.11, 8))} color={gold} />
				))}
			</group>
		);
	}
	return null;
};

const Sword: React.FC = () => (
	<group rotation={[-Math.PI / 2, 0, 0]}>
		<Flat p={[0, -0.12, 0]} s={[3, 0.5, 1]} geo={line(0.08)} color={glow('#8c93a8', 1)} />
		<Flat p={[0, -0.7, 0]} s={[0.9, 1, 0.35]} geo={line(1.0)} color={glow('#e6edf0', 1.6)} />
	</group>
);

export const Avatar: React.FC<{
	cast: CastMember;
	pose: Pose;
	x: number;
	z?: number;
	facing: 1 | -1;
	rotY?: number;
	expression: string;
	sword?: boolean;
	scale?: number;
	trail?: Pose[]; // poses of the previous frames, newest first: drives the motion arcs
}> = ({cast, pose, x, z = 0, facing, rotY, expression, sword, scale = 1, trail}) => {
	const base = BODY[cast.skin] ?? cast.color;
	const near = glow(base, cast.skin === 'god' ? 1.9 : 1.3);
	const far = glow(base, 0.55); // limbs on the far side read as grey, like a 2D stick animation
	const yaw = rotY ?? facing * (Math.PI / 2 - 0.45);
	// local x points away from the camera when sin(yaw) > 0; limbs on that side are the far ones
	const farSide = Math.sign(Math.sin(yaw)) || 1;
	const tint = (side: number) => (side === farSide ? far : near);
	return (
		<group position={[x, 0, z]} rotation={[0, yaw, 0]} scale={scale}>
			{trail &&
				([1, -1] as const).map((side) => (
					<React.Fragment key={side}>
						<Arc pts={[pose, ...trail].map((p) => fist(p, side))} min={0.45} />
						<Arc pts={[pose, ...trail].map((p) => foot(p, side))} min={0.75} />
					</React.Fragment>
				))}
			<group rotation={[-pose.rot, 0, 0]}>
				<group position={[0, HIP_Y + pose.y, 0]}>
					<Limb x={-0.04} y={0} a={pose.lh} b={pose.lk} l={LEG} color={tint(-1)} />
					<Limb x={0.04} y={0} a={pose.rh} b={pose.rk} l={LEG} color={tint(1)} />
					<group rotation={[pose.lean, 0, 0]}>
						<Flat p={[0, TORSO / 2, 0]} geo={line(TORSO)} color={near} />
						<Limb x={-0.05} y={SHOULDER} a={pose.ls} b={pose.le} l={ARM} color={tint(-1)} />
						<Limb x={0.05} y={SHOULDER} a={pose.rs} b={pose.re} l={ARM} color={tint(1)} end={sword && <Sword />} />
						{/* head turns further toward the camera than the body, so the face reads in profile staging */}
						<group position={[0, TORSO, 0]} rotation={[0, rotY == null ? -facing * 0.45 : 0, 0]}>
							<group rotation={[pose.head, 0, 0]}>
								<Flat p={[0, HEAD_C, 0]} geo={memo('head', () => new SphereGeometry(HEAD_R, 48, 32))} color={near} map={sphereFace(expression, cast.skin, '#ffffff')} />
								<Hat hat={cast.hat} color={glow(base, 0.8)} />
							</group>
						</group>
					</group>
				</group>
			</group>
		</group>
	);
};
