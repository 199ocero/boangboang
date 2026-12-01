// 3D building blocks. World units: avatars are ~2.6 tall, feet on y=0, actors stand on z=0.
import React, {useLayoutEffect, useMemo, useRef} from 'react';
import {EnvLight} from './Cinematic';
import {CanvasTexture, Color, InstancedMesh, Matrix4, Quaternion, RepeatWrapping, SRGBColorSpace, Vector3} from 'three';

export type V3 = [number, number, number];

/** Deterministic pseudo-random in [0,1) — renders must be identical across frames and machines. */
export const rand = (seed: number) => {
	const s = Math.sin(seed * 12.9898 + 78.233) * 43758.5453;
	return s - Math.floor(s);
};

export const Box: React.FC<{
	p?: V3;
	s: V3;
	r?: V3;
	color: string;
	emissive?: number; // glow strength; emissive colour = color
	opacity?: number;
	rough?: number;
	metal?: number;
	shadow?: boolean;
}> = ({p = [0, 0, 0], s, r = [0, 0, 0], color, emissive = 0, opacity = 1, rough = 0.6, metal = 0, shadow = true}) => (
	<mesh position={p} rotation={r} castShadow={shadow && opacity === 1} receiveShadow={shadow}>
		<boxGeometry args={s} />
		<meshStandardMaterial color={color} emissive={emissive ? color : '#000000'} emissiveIntensity={emissive} transparent={opacity < 1} opacity={opacity} roughness={rough} metalness={metal} depthWrite={opacity === 1} />
	</mesh>
);

/** Many static boxes in one draw call (shelf products, windows, leaves). */
export const Boxes: React.FC<{items: {p: V3; s: V3; color: string}[]; emissive?: number; shadow?: boolean}> = ({items, emissive = 0, shadow = true}) => {
	const ref = useRef<InstancedMesh>(null);
	useLayoutEffect(() => {
		const m = new Matrix4();
		const q = new Quaternion();
		items.forEach((it, i) => {
			ref.current!.setMatrixAt(i, m.compose(new Vector3(...it.p), q, new Vector3(...it.s)));
			ref.current!.setColorAt(i, new Color(it.color));
		});
		ref.current!.instanceMatrix.needsUpdate = true;
		if (ref.current!.instanceColor) ref.current!.instanceColor.needsUpdate = true;
	}, [items]);
	return (
		<instancedMesh ref={ref} args={[undefined, undefined, items.length]} castShadow={shadow} receiveShadow={shadow}>
			<boxGeometry />
			<meshStandardMaterial roughness={0.6} emissive={emissive ? '#ffffff' : '#000000'} emissiveIntensity={emissive * 0.25} />
		</instancedMesh>
	);
};

const textures = new Map<string, CanvasTexture>();
/** Checker tile texture, cached. */
export function tiles(a: string, b: string, repeat: number) {
	const key = `${a}${b}${repeat}`;
	if (!textures.has(key)) {
		const c = document.createElement('canvas');
		c.width = c.height = 128;
		const g = c.getContext('2d')!;
		g.fillStyle = a;
		g.fillRect(0, 0, 128, 128);
		g.fillStyle = b;
		g.fillRect(0, 0, 64, 64);
		g.fillRect(64, 64, 64, 64);
		g.strokeStyle = 'rgba(0,0,0,0.08)';
		g.lineWidth = 2;
		g.strokeRect(0, 0, 128, 128);
		g.strokeRect(0, 0, 64, 64);
		g.strokeRect(64, 64, 64, 64);
		const t = new CanvasTexture(c);
		t.wrapS = t.wrapT = RepeatWrapping;
		t.repeat.set(repeat, repeat * 0.66);
		t.colorSpace = SRGBColorSpace;
		t.anisotropy = 16; // no shimmering on floors at grazing angles when the camera moves
		textures.set(key, t);
	}
	return textures.get(key)!;
}

export const Floor: React.FC<{a: string; b: string; repeat?: number; y?: number; z?: number; w?: number; d?: number}> = ({a, b, repeat = 30, y = 0, z = -10, w = 60, d = 40}) => {
	const map = useMemo(() => tiles(a, b, repeat), [a, b, repeat]);
	return (
		<mesh position={[0, y, z]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[w, d]} />
			<meshStandardMaterial map={map} roughness={0.8} />
		</mesh>
	);
};

/** Background colour, fog, sky/ground light and a shadow-casting key light. */
/** Key light (shadows) + rim light (separates actors from the background) + soft environment fill. */
// Stick-animation mood: lit surfaces fall to near-black so the glowing (unlit) figures and the sets'
// emissive accents carry the frame. 1 = original lighting.
const DIM = 0.02;
const dimHex = (hex: string) => '#' + new Color(hex).multiplyScalar(DIM * 0.5).getHexString();

export const Atmosphere: React.FC<{bg: string; fog?: [number, number]; sky: string; ground: string; hemi: number; sun: V3; sunColor?: string; sunPower: number; env?: number}> = ({bg: rawBg, fog, sky, ground, hemi: rawHemi, sun, sunColor = '#ffffff', sunPower: rawSun, env: rawEnv = 0.3}) => {
	const bg = dimHex(rawBg), hemi = rawHemi * DIM, sunPower = rawSun * DIM, env = rawEnv * DIM;
	return (
	<>
		<EnvLight intensity={env} />
		<directionalLight position={[-sun[0] * 0.6, sun[1] * 0.8, -12]} intensity={sunPower * 0.9} color={sky} />
		<color attach="background" args={[bg]} />
		{fog && <fog attach="fog" args={[bg, fog[0], fog[1]]} />}
		<hemisphereLight args={[sky, ground, hemi * 0.65]} />
		<directionalLight
			position={sun}
			intensity={sunPower * 1.4}
			color={sunColor}
			castShadow
			shadow-mapSize={[4096, 4096]}
			shadow-camera-left={-16}
			shadow-camera-right={16}
			shadow-camera-top={12}
			shadow-camera-bottom={-6}
			shadow-camera-near={0.5}
			shadow-camera-far={60}
			shadow-radius={5} // three r18x dropped PCFSoftShadowMap; PCF + radius gives soft, non-stepped edges
			shadow-bias={-0.0004}
			shadow-normalBias={0.04}
		/>
	</>
	);
};
