// Blocky 3D avatar (R15-like: jointed elbows and knees). Original design: no third-party assets or branding.
import React from 'react';
import {Color} from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type {CastMember} from '../schema';
import type {Pose} from './actions';
import {faceTexture} from './face';

const SKIN: Record<string, string> = {normal: '#f2c38f', zombie: '#7fa865', god: '#f4d56a'};
const HEAD = new RoundedBoxGeometry(0.66, 0.62, 0.62, 3, 0.1);
const TORSO = new RoundedBoxGeometry(1.0, 1.0, 0.5, 2, 0.04);
const HIP_Y = 1.0;
export const HEAD_Y = HIP_Y + 1.0 + 0.33; // head centre when standing
export const CLOSEUP = 1; // closeup camera distance factor

const darken = (hex: string, k: number) => '#' + new Color(hex).multiplyScalar(k).getHexString();

const Part: React.FC<{s: [number, number, number]; p?: [number, number, number]; color: string; glow?: number}> = ({s, p = [0, 0, 0], color, glow = 0}) => (
	<mesh position={p} castShadow receiveShadow>
		<boxGeometry args={s} />
		<meshStandardMaterial color={color} roughness={0.55} emissive={glow ? color : '#000000'} emissiveIntensity={glow} />
	</mesh>
);

/** Two-segment limb swinging forward/back. Angles follow actions.ts (positive = forward). */
const Limb: React.FC<{x: number; y: number; a: number; b: number; w: number; l1: number; l2: number; upper: string; lower: string; glow?: number; hand?: React.ReactNode}> = ({x, y, a, b, w, l1, l2, upper, lower, glow, hand}) => (
	<group position={[x, y, 0]} rotation={[-a, 0, 0]}>
		<Part s={[w, l1 + 0.04, w]} p={[0, -l1 / 2, 0]} color={upper} glow={glow} />
		{/* joint block hides the gap when the elbow/knee bends */}
		<Part s={[w * 0.98, w * 0.6, w * 0.98]} p={[0, -l1, 0]} color={lower} glow={glow} />
		<group position={[0, -l1, 0]} rotation={[-b, 0, 0]}>
			<Part s={[w * 0.96, l2, w * 0.96]} p={[0, -l2 / 2, 0]} color={lower} glow={glow} />
			{hand && <group position={[0, -l2, 0]}>{hand}</group>}
		</group>
	</group>
);

const Hat: React.FC<{hat: string; color: string}> = ({hat, color}) => {
	if (hat === 'cap')
		return (
			<group position={[0, 0.66, 0]}>
				<Part s={[0.7, 0.18, 0.66]} color={color} />
				<Part s={[0.56, 0.05, 0.36]} p={[0, -0.06, 0.48]} color={color} />
			</group>
		);
	if (hat === 'helmet')
		return (
			<group position={[0, 0.6, 0]}>
				<mesh castShadow>
					<boxGeometry args={[0.76, 0.3, 0.72]} />
					<meshStandardMaterial color="#8a9096" metalness={0.6} roughness={0.35} />
				</mesh>
				<Part s={[0.1, 0.4, 0.1]} p={[0, 0.05, 0.38]} color="#6d7378" />
			</group>
		);
	if (hat === 'crown')
		return (
			<group position={[0, 0.72, 0]}>
				<mesh castShadow>
					<cylinderGeometry args={[0.32, 0.32, 0.16, 8, 1, true]} />
					<meshStandardMaterial color="#e7b93b" metalness={0.8} roughness={0.25} side={2} emissive="#7a5a10" emissiveIntensity={0.3} />
				</mesh>
				{[0, 1, 2, 3, 4].map((i) => (
					<mesh key={i} position={[Math.sin((i / 5) * Math.PI * 2) * 0.3, 0.16, Math.cos((i / 5) * Math.PI * 2) * 0.3]} castShadow>
						<coneGeometry args={[0.07, 0.18, 4]} />
						<meshStandardMaterial color="#e7b93b" metalness={0.8} roughness={0.25} />
					</mesh>
				))}
			</group>
		);
	return null;
};

const Sword: React.FC = () => (
	<group rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
		<Part s={[0.08, 0.12, 0.08]} color="#5a3d22" />
		<Part s={[0.36, 0.06, 0.1]} p={[0, -0.09, 0]} color="#a07a3a" />
		<mesh position={[0, -0.75, 0]} castShadow>
			<boxGeometry args={[0.1, 1.25, 0.03]} />
			<meshStandardMaterial color="#dfe6ea" metalness={0.9} roughness={0.2} />
		</mesh>
	</group>
);

/** facing 1 = towards +x, -1 = towards -x; turned 25° towards the camera so faces read. */
export const rotFor = (facing: number) => facing * (Math.PI / 2 - 0.45);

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
}> = ({cast, pose, x, z = 0, facing, rotY, expression, sword, scale = 1}) => {
	const skin = SKIN[cast.skin] ?? SKIN.normal;
	const glow = cast.skin === 'god' ? 0.35 : 0;
	const shirt = cast.color;
	const pants = darken(cast.color, 0.45);
	return (
		<group position={[x, 0, z]} rotation={[0, rotY ?? rotFor(facing), 0]} scale={scale}>
			<group rotation={[-pose.rot, 0, 0]}>
				<group position={[0, HIP_Y + pose.y, 0]}>
					<Limb x={-0.25} y={0} a={pose.lh} b={pose.lk} w={0.48} l1={0.5} l2={0.5} upper={pants} lower={pants} glow={glow} />
					<Limb x={0.25} y={0} a={pose.rh} b={pose.rk} w={0.48} l1={0.5} l2={0.5} upper={pants} lower={pants} glow={glow} />
					<group rotation={[pose.lean, 0, 0]}>
						<mesh geometry={TORSO} position={[0, 0.5, 0]} castShadow receiveShadow>
							<meshStandardMaterial color={shirt} roughness={0.55} emissive={glow ? shirt : '#000000'} emissiveIntensity={glow} />
						</mesh>
						<Limb x={-0.75} y={0.92} a={pose.ls} b={pose.le} w={0.46} l1={0.48} l2={0.5} upper={shirt} lower={skin} glow={glow} />
						<Limb x={0.75} y={0.92} a={pose.rs} b={pose.re} w={0.46} l1={0.48} l2={0.5} upper={shirt} lower={skin} glow={glow} hand={sword && <Sword />} />
						<group position={[0, 1.0, 0]} rotation={[pose.head, 0, 0]}>
							<mesh geometry={HEAD} position={[0, 0.33, 0]} castShadow receiveShadow>
								<meshStandardMaterial color={skin} roughness={0.5} emissive={glow ? skin : '#000000'} emissiveIntensity={glow} />
							</mesh>
							<mesh position={[0, 0.33, 0.312]}>
								<planeGeometry args={[0.58, 0.58]} />
								<meshBasicMaterial map={faceTexture(expression, cast.skin)} transparent depthWrite={false} />
							</mesh>
							<Hat hat={cast.hat} color={cast.color} />
						</group>
					</group>
				</group>
			</group>
		</group>
	);
};
