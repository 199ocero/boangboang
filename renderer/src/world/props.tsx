import React from 'react';
import {sample} from '../rig/actions';
import {Avatar} from '../rig/StickAvatar';
import {Box, rand} from './three';

const Wheel: React.FC<{p: [number, number, number]; r: number; w: number}> = ({p, r, w}) => (
	<mesh position={p} rotation={[Math.PI / 2, 0, 0]} castShadow>
		<cylinderGeometry args={[r, r, w, 20]} />
		<meshStandardMaterial color="#222024" roughness={0.8} />
	</mesh>
);

const Cart: React.FC = () => (
	<group position={[0, 0, -0.9]}>
		<Box p={[0, 0.85, 0]} s={[1.3, 0.7, 0.8]} color="#b4bec4" opacity={0.35} rough={0.3} shadow={false} />
		{[-0.65, 0.65].map((x) => (
			<group key={x}>
				<Box p={[x, 0.85, 0.4]} s={[0.04, 0.7, 0.04]} color="#8b959b" metal={0.8} rough={0.3} />
				<Box p={[x, 0.85, -0.4]} s={[0.04, 0.7, 0.04]} color="#8b959b" metal={0.8} rough={0.3} />
				<Box p={[x * 0.85, 0.3, 0]} s={[0.04, 0.5, 0.04]} color="#8b959b" metal={0.8} />
			</group>
		))}
		<Box p={[0, 1.2, 0]} s={[1.34, 0.04, 0.84]} color="#8b959b" metal={0.8} rough={0.3} />
		<Box p={[-0.85, 1.35, 0]} s={[0.06, 0.06, 0.9]} color="#c9573f" />
		{[-0.5, 0.5].map((x) => [-0.3, 0.3].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.08, z]} r={0.08} w={0.06} />))}
	</group>
);

const Crate: React.FC = () => (
	<group position={[0, 0.45, -0.8]}>
		<Box s={[0.9, 0.9, 0.9]} color="#c49a6c" />
		{[-0.3, 0, 0.3].map((y) => (
			<Box key={y} p={[0, y, 0.46]} s={[0.92, 0.05, 0.03]} color="#9b7650" />
		))}
	</group>
);

const Barricade: React.FC = () => (
	<group position={[0, 0, -0.9]}>
		{[0.35, 0.9, 1.45].map((y, i) => (
			<Box key={y} p={[0, y, 0.12]} s={[2.4, 0.3, 0.12]} r={[0, 0, (i - 1) * 0.12]} color="#a07a50" />
		))}
		{[-0.9, 0.9].map((x) => (
			<Box key={x} p={[x, 0.9, 0]} s={[0.18, 1.8, 0.18]} color="#7c5c3e" />
		))}
	</group>
);

const Car: React.FC = () => (
	<group position={[0, 0, -1.4]}>
		<Box p={[0, 0.6, 0]} s={[3.9, 0.75, 1.8]} color="#c9473a" rough={0.35} metal={0.2} />
		<Box p={[-0.2, 1.3, 0]} s={[2.1, 0.7, 1.6]} color="#c9473a" rough={0.35} metal={0.2} />
		<Box p={[-0.2, 1.3, 0]} s={[2.0, 0.55, 1.65]} color="#9fc3d8" rough={0.1} metal={0.3} />
		<Box p={[1.96, 0.7, 0.55]} s={[0.04, 0.18, 0.35]} color="#fff6d6" emissive={2} />
		<Box p={[1.96, 0.7, -0.55]} s={[0.04, 0.18, 0.35]} color="#fff6d6" emissive={2} />
		{[-1.25, 1.25].map((x) => [-0.85, 0.85].map((z) => <Wheel key={`${x}${z}`} p={[x, 0.36, z]} r={0.36} w={0.3} />))}
	</group>
);

const DULL = ['#6f6658', '#56656e', '#7d6f52', '#635670', '#6e524a', '#4f5f4a'];
const ZombieCrowd: React.FC<{frame: number}> = ({frame}) => (
	<group>
		{Array.from({length: 11}, (_, i) => {
			const r = rand(i + 41);
			const idle = sample('idle', frame * (0.6 + r) + i * 17);
			return (
				<Avatar
					key={i}
					cast={{id: `z${i}`, name: '', hat: 'none', skin: 'zombie', color: DULL[i % DULL.length]}}
					pose={{...idle, ls: 1.4 + r * 0.25, le: 0.15, rs: 1.3 + Math.sin(frame * 0.1 + i) * 0.1, re: 0.2, lean: 0.15 + r * 0.1, head: 0.2 * Math.sin(frame * 0.07 + i)}}
					x={-3.2 + i * 0.62 + r * 0.3}
					z={-1.2 - rand(i + 3) * 2.2}
					facing={1}
					rotY={(r - 0.5) * 0.9}
					expression="neutral"
					scale={0.9 + r * 0.15}
				/>
			);
		})}
	</group>
);

export const Prop: React.FC<{kind: string; x: number; frame: number}> = ({kind, x, frame}) => (
	<group position={[x, 0, 0]}>
		{kind === 'cart' && <Cart />}
		{kind === 'crate' && <Crate />}
		{kind === 'barricade' && <Barricade />}
		{kind === 'car' && <Car />}
		{kind === 'zombie_crowd' && <ZombieCrowd frame={frame} />}
	</group>
);
