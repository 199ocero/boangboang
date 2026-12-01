// 3D sets. Actors stand on z=0 and walk along x (about -7..7 is on screen); scenery sits behind (z<0).
import React from 'react';
import {Atmosphere, Box, Boxes, Floor, rand, type V3} from './three';

type Item = {p: V3; s: V3; color: string};
const PRODUCT = ['#d9573f', '#f0b13b', '#3f9a9b', '#7aae4a', '#ece4cf', '#3f6fb0', '#c8665a', '#f2d36a', '#9a5ab0'];

/** A run of shelves along x at depth z, with stocked products (runs of identical items). */
function shelfProducts(x0: number, x1: number, z: number, seed: number): Item[] {
	const out: Item[] = [];
	[0.32, 1.07, 1.82, 2.57].forEach((y, row) => {
		let i = 0;
		for (let x = x0 + 0.2; x < x1 - 0.2; x += 0.3, i++) {
			const run = Math.floor(i / 4);
			const h = 0.34 + rand(seed + row * 7 + run * 0.1) * 0.3;
			out.push({p: [x, y + 0.05 + h / 2, z + 0.1], s: [0.26, h, 0.5], color: PRODUCT[Math.floor(rand(seed * 31 + row * 13 + run) * PRODUCT.length)]});
		}
	});
	return out;
}

const ShelfRun: React.FC<{x0: number; x1: number; z: number; seed: number}> = ({x0, x1, z, seed}) => {
	const items = React.useMemo(() => shelfProducts(x0, x1, z, seed), [x0, x1, z, seed]);
	const w = x1 - x0;
	const cx = (x0 + x1) / 2;
	const posts = Math.round(w / 3);
	return (
		<group>
			<Box p={[cx, 1.6, z - 0.32]} s={[w, 3.2, 0.1]} color="#cfc6b0" />
			{[0.32, 1.07, 1.82, 2.57].map((y) => (
				<Box key={y} p={[cx, y, z]} s={[w, 0.08, 0.8]} color="#9a8a72" />
			))}
			{Array.from({length: posts + 1}, (_, i) => (
				<Box key={i} p={[x0 + i * (w / posts), 1.6, z]} s={[0.1, 3.2, 0.82]} color="#7d6e5a" />
			))}
			<Boxes items={items} />
		</group>
	);
};

const City: React.FC<{z: number; seed: number; color: string; lit?: number}> = ({z, seed, color, lit = 0.45}) => {
	const {blocks, windows} = React.useMemo(() => {
		const blocks: Item[] = [];
		const windows: Item[] = [];
		for (let i = 0; i < 16; i++) {
			const w = 2.5 + rand(seed + i) * 2.5;
			const h = 3 + rand(seed + i * 3) * 9;
			const x = -24 + i * 3.2;
			const bz = z - rand(seed + i * 5) * 4;
			blocks.push({p: [x, h / 2, bz], s: [w, h, 3], color});
			for (let wy = 1; wy < h - 0.5; wy += 1.1)
				for (let wx = -w / 2 + 0.6; wx < w / 2 - 0.3; wx += 0.8)
					if (rand(seed * 7 + i * 31 + wy * 3 + wx * 11) < lit) windows.push({p: [x + wx, wy, bz + 1.52], s: [0.4, 0.55, 0.05], color: '#ffd98a'});
		}
		return {blocks, windows};
	}, [z, seed, color, lit]);
	return (
		<>
			<Boxes items={blocks} shadow={false} />
			<Boxes items={windows} emissive={6} shadow={false} />
		</>
	);
};

const CeilingLights: React.FC<{y?: number; z?: number}> = ({y = 5.2, z = -1}) => (
	<>
		{[-9, -4.5, 0, 4.5, 9].map((x) => (
			<Box key={x} p={[x, y, z]} s={[2.2, 0.08, 0.5]} color="#fff6dc" emissive={2.5} shadow={false} />
		))}
	</>
);

const SupermarketAisle: React.FC = () => (
	<>
		<Atmosphere bg="#e9e1cd" fog={[18, 45]} sky="#fffaf0" ground="#b9a98a" hemi={1.7} sun={[5, 10, 9]} sunColor="#fff3dd" sunPower={2.2} />
		<Floor a="#e4ddcc" b="#d8cfbb" />
		<Box p={[0, 3.5, -7]} s={[60, 7, 0.2]} color="#e6dcc4" />
		<ShelfRun x0={-15} x1={15} z={-2.6} seed={3} />
		<ShelfRun x0={-15} x1={15} z={-6.2} seed={9} />
		<CeilingLights />
		<Box p={[0, 4.3, -2.6]} s={[1.8, 0.6, 0.1]} color="#2f7f78" />
	</>
);

const SupermarketFront: React.FC = () => (
	<>
		<Atmosphere bg="#191c38" fog={[25, 70]} sky="#cfd6ff" ground="#3a3550" hemi={0.9} sun={[2, 9, 8]} sunColor="#fff0d2" sunPower={1.8} />
		<Floor a="#e4ddcc" b="#d8cfbb" z={6} d={18} />
		<Floor a="#15161f" b="#13141c" repeat={8} y={-0.01} z={-24} d={40} />
		<City z={-20} seed={4} color="#0e1024" />
		<mesh position={[9, 11, -38]}>
			<sphereGeometry args={[1.4, 24, 16]} />
			<meshBasicMaterial color="#f6efd6" />
		</mesh>
		{/* glass storefront */}
		<Box p={[0, 2.3, -3.2]} s={[18, 4.6, 0.05]} color="#5f7f9f" opacity={0.07} rough={0.05} shadow={false} />
		{Array.from({length: 9}, (_, i) => (
			<Box key={i} p={[-9 + i * 2.25, 2.3, -3.2]} s={[0.14, 4.6, 0.2]} color="#3a3f4a" metal={0.4} />
		))}
		<Box p={[0, 4.65, -3.2]} s={[18.2, 0.2, 0.25]} color="#3a3f4a" />
		<Box p={[0, 5.25, -3.15]} s={[18.4, 0.9, 0.3]} color="#2f7f78" />
		<Box p={[0, 4.35, -3.05]} s={[2.6, 0.25, 0.2]} color="#2b2f37" />
		<Box p={[0.9, 4.35, -2.94]} s={[0.12, 0.12, 0.05]} color="#ff4b3a" emissive={4} shadow={false} />
		<Box p={[0, 0.02, -1.9]} s={[3.2, 0.04, 1.6]} color="#4e403d" />
		<CeilingLights z={0} />
	</>
);

const Office: React.FC = () => (
	<>
		<Atmosphere bg="#d9cfb8" fog={[18, 40]} sky="#fffaf0" ground="#8f8a80" hemi={1.4} sun={[4, 9, 8]} sunColor="#fff1da" sunPower={2} />
		<Floor a="#8f8a80" b="#878277" repeat={24} />
		<Box p={[0, 3, -3.2]} s={[40, 6, 0.2]} color="#d6cbb2" />
		<Box p={[0, 2.6, -3.05]} s={[5, 3.1, 0.15]} color="#2c2c33" />
		{Array.from({length: 12}, (_, i) => (
			<Box key={i} p={[-1.8 + (i % 4) * 1.2, 3.65 - Math.floor(i / 4) * 0.95, -2.96]} s={[1.05, 0.8, 0.04]} color={rand(i + 3) > 0.3 ? '#3f6a8f' : '#4d7f6a'} emissive={1.1} shadow={false} />
		))}
		<pointLight position={[0, 2.5, -1.5]} intensity={6} distance={7} color="#9cc2ff" />
		<Box p={[0, 1.0, -1.7]} s={[6.5, 0.12, 1.4]} color="#8a6f55" />
		{[-3, 3].map((x) => (
			<Box key={x} p={[x, 0.5, -1.7]} s={[0.12, 1, 1.2]} color="#6e5844" />
		))}
		<Box p={[-6.2, 2.6, -3.05]} s={[2.2, 1.6, 0.08]} color="#b8925f" />
		<Box p={[-6.4, 2.7, -3.0]} s={[0.6, 0.8, 0.02]} r={[0, 0, 0.08]} color="#f4efe2" />
		<Box p={[6.5, 1.6, -3.05]} s={[1.6, 3.2, 0.1]} color="#7e8a8c" />
	</>
);

const Stockroom: React.FC = () => {
	const boxes = React.useMemo(() => {
		const out: Item[] = [];
		[-8, -3, 2, 7].forEach((x, i) =>
			[0.25, 1.65, 3.05].forEach((y, r) =>
				[-1.2, 0, 1.2].forEach((bx, j) => {
					if (rand(i * 9 + r * 3 + j) > 0.25) {
						const h = 0.6 + rand(i + r + j * 7) * 0.4;
						out.push({p: [x + bx, y + 0.06 + h / 2, -2.8], s: [1, h, 0.9], color: rand(j + r * 5 + i) > 0.5 ? '#c49a6c' : '#b48a5c'});
					}
				}),
			),
		);
		return out;
	}, []);
	return (
		<>
			<Atmosphere bg="#2e2723" fog={[12, 35]} sky="#ffe6c4" ground="#3e3530" hemi={0.8} sun={[3, 9, 7]} sunColor="#ffd9a8" sunPower={1.6} />
			<Floor a="#8f8478" b="#877c70" repeat={16} />
			<Box p={[0, 3, -4]} s={[40, 6, 0.2]} color="#a58c78" />
			{[-8, -3, 2, 7].map((x) => (
				<group key={x}>
					{[-1.9, 1.9].map((dx) => (
						<Box key={dx} p={[x + dx, 2.1, -2.8]} s={[0.14, 4.2, 1]} color="#3f5a7a" metal={0.3} />
					))}
					{[0.25, 1.65, 3.05].map((y) => (
						<Box key={y} p={[x, y, -2.8]} s={[3.9, 0.1, 1]} color="#e0893a" />
					))}
				</group>
			))}
			<Boxes items={boxes} />
			<Box p={[4.5, 4.6, -3.85]} s={[1, 0.38, 0.1]} color="#3fbf6a" emissive={3} shadow={false} />
			<pointLight position={[-2, 5, 0]} intensity={18} distance={14} color="#ffd29a" />
		</>
	);
};

const Street: React.FC = () => (
	<>
		<Atmosphere bg="#d0a6b7" fog={[18, 60]} sky="#ffd9c2" ground="#5a4e68" hemi={1.3} sun={[-12, 5, 6]} sunColor="#ffb37a" sunPower={2.6} />
		<Floor a="#aaa29d" b="#a39b96" repeat={30} z={5} d={14} />
		<Box p={[0, -0.08, -2.05]} s={[60, 0.16, 0.25]} color="#8d8682" />
		<Floor a="#4e4b52" b="#4b484f" repeat={4} y={-0.15} z={-6} d={8} />
		{[-12, -7, -2, 3, 8, 13].map((x) => (
			<Box key={x} p={[x, -0.13, -6]} s={[2, 0.02, 0.18]} color="#efe6c8" shadow={false} />
		))}
		<Floor a="#aaa29d" b="#a39b96" repeat={30} z={-12.5} d={5} />
		<City z={-17} seed={11} color="#7a6688" lit={0.25} />
		{[-8, 0, 8].map((x) => (
			<group key={x}>
				<Box p={[x, 2, -1.6]} s={[0.12, 4, 0.12]} color="#2d2a30" metal={0.5} />
				<Box p={[x, 4, -1.4]} s={[0.5, 0.15, 0.4]} color="#ffe8b0" emissive={3} shadow={false} />
				<pointLight position={[x, 3.7, -1.2]} intensity={8} distance={8} color="#ffd9a0" />
			</group>
		))}
	</>
);

const Forest: React.FC = () => {
	const {trunks, leaves} = React.useMemo(() => {
		const trunks: Item[] = [];
		const leaves: Item[] = [];
		for (let i = 0; i < 46; i++) {
			const x = -20 + rand(i) * 40;
			const z = -2.8 - rand(i + 100) * 20;
			const h = 2.2 + rand(i + 7) * 1.6;
			trunks.push({p: [x, h / 2, z], s: [0.5, h, 0.5], color: '#6b4e36'});
			const g = ['#4f8a3f', '#5a9a46', '#467d38'][i % 3];
			leaves.push({p: [x, h + 0.6, z], s: [2.2, 1.4, 2.2], color: g});
			leaves.push({p: [x + 0.2, h + 1.6, z - 0.1], s: [1.4, 1, 1.4], color: g});
		}
		return {trunks, leaves};
	}, []);
	return (
		<>
			<Atmosphere bg="#bfe0f0" fog={[14, 48]} sky="#e8f6ff" ground="#4c7a3a" hemi={1.5} sun={[7, 12, 7]} sunColor="#fff4dc" sunPower={2.8} />
			<Floor a="#6aa84f" b="#64a24a" repeat={30} />
			<Boxes items={trunks} />
			<Boxes items={leaves} />
			{[-5, 4, 9].map((x, i) => (
				<Box key={x} p={[x, 0.25, -1.4 - i * 0.4]} s={[0.8, 0.5, 0.7]} r={[0, i, 0]} color="#8f8f8a" />
			))}
		</>
	);
};

const TowerFloor: React.FC<{frame: number}> = ({frame}) => (
	<>
		<Atmosphere bg="#1d1726" fog={[14, 45]} sky="#b3a8d8" ground="#3a3046" hemi={1.3} sun={[-4, 10, 8]} sunColor="#c9d4ff" sunPower={1.8} />
		<Floor a="#5b5566" b="#534d5e" repeat={20} />
		<Box p={[0, 4, -6]} s={[40, 8, 0.4]} color="#4a4458" />
		{[-6.5, 6.5].map((x, i) => (
			<group key={x}>
				<Box p={[x, 3.5, -2.6]} s={[1.2, 7, 1.2]} color="#6a6278" />
				<Box p={[x, 0.2, -2.6]} s={[1.6, 0.4, 1.6]} color="#5a5368" />
				<Box p={[x, 2.4, -1.9]} s={[0.18, 0.5, 0.18]} color="#3b2a1c" />
				<Box p={[x, 2.75, -1.9]} s={[0.26, 0.3, 0.26]} color="#ffb347" emissive={4} shadow={false} />
				<pointLight position={[x, 2.9, -1.4]} intensity={22 + 5 * Math.sin(frame * 0.5 + i * 2)} distance={11} color="#ff9a3c" />
			</group>
		))}
		<Box p={[0, 3, -5.7]} s={[4.2, 6, 0.3]} color="#2a2534" />
		<mesh position={[0, 3.4, -5.5]}>
			<torusGeometry args={[0.7, 0.06, 8, 40]} />
			<meshStandardMaterial color="#7fd6ff" emissive="#7fd6ff" emissiveIntensity={3} />
		</mesh>
		<pointLight position={[0, 3.4, -4.8]} intensity={4} distance={6} color="#7fd6ff" />
	</>
);

const SystemVoid: React.FC<{frame: number}> = ({frame}) => (
	<>
		<Atmosphere bg="#050a1c" fog={[10, 40]} sky="#7fb8ff" ground="#0a0f20" hemi={0.9} sun={[0, 10, 8]} sunColor="#bfe6ff" sunPower={1.3} />
		<mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
			<planeGeometry args={[80, 80]} />
			<meshStandardMaterial color="#0a1430" roughness={0.9} />
		</mesh>
		<gridHelper args={[80, 80, '#6fd3ff', '#1d3a78']} position={[0, 0.01, 0]} />
		{Array.from({length: 18}, (_, i) => (
			<Box key={i} p={[-12 + rand(i) * 24, 1 + rand(i + 50) * 6, -3 - rand(i + 9) * 14]} s={[0.3, 0.3, 0.3]} r={[frame * 0.02 + i, frame * 0.03 + i, 0]} color="#6fd3ff" emissive={2.5} shadow={false} />
		))}
	</>
);

/** Home at night, cut away at the front door (x=0): cold hallway on the left, warm apartment on the right. */
const Apartment: React.FC<{frame: number}> = ({frame}) => {
	const flicker = rand(Math.floor(frame / 4)) > 0.88 ? 1.5 : 9; // dying hallway tube
	return (
		<>
			<Atmosphere bg="#14151c" fog={[14, 36]} sky="#ffe2bd" ground="#2c2a30" hemi={0.7} sun={[4, 9, 7]} sunColor="#ffd9a8" sunPower={1.2} />
			{/* hallway: worn tile, green-grey wall, neighbour's door, fluorescent tube */}
			<Box p={[-10, 0.005, -2]} s={[20, 0.01, 12]} color="#5d625c" />
			<Box p={[-8, 3, -3.1]} s={[16, 6, 0.2]} color="#6f7a70" />
			<Box p={[-6.5, 1.1, -2.95]} s={[1.1, 2.2, 0.1]} color="#5a4636" />
			<Box p={[-6.5, 2.45, -2.9]} s={[0.3, 0.2, 0.04]} color="#c9c2a8" />
			<Box p={[-3.5, 4.6, -1.5]} s={[1.6, 0.08, 0.25]} color="#dff3ff" emissive={flicker * 0.4} shadow={false} />
			<pointLight position={[-3.5, 4.2, -1]} intensity={flicker} distance={9} color="#cfe8ff" />
			{/* home: wood floor, warm wall, boarded window over the city, kitchen counter, lamp */}
			<Floor a="#7a5a40" b="#73553c" repeat={24} />
			<Box p={[8, 3, -3.1]} s={[16, 6, 0.2]} color="#b89a7a" />
			<Box p={[2.6, 2.6, -2.98]} s={[2.2, 1.6, 0.05]} color="#2b3a66" emissive={0.6} shadow={false} />
			{[-0.4, 0, 0.4].map((dy, i) => (
				<Box key={dy} p={[2.6, 2.6 + dy, -2.9]} s={[2.5, 0.2, 0.06]} r={[0, 0, (i - 1) * 0.08]} color="#8a6a48" />
			))}
			<Box p={[6, 0.5, -2.5]} s={[3, 1, 1]} color="#d8d0c0" />
			<Box p={[6, 1.03, -2.5]} s={[3.1, 0.06, 1.05]} color="#6b6458" />
			<Box p={[4.2, 1.5, -2.6]} s={[0.4, 0.5, 0.4]} color="#ffcf8a" emissive={3} shadow={false} />
			<pointLight position={[4.2, 2, -1.8]} intensity={10} distance={9} color="#ffbf73" />
			{/* the front door, seen edge-on in the cut wall, with the height marks on its frame */}
			<Box p={[0, 2.5, -1.2]} s={[0.3, 5, 3.6]} color="#3a3436" />
			<Box p={[0, 1.1, -0.2]} s={[0.36, 2.2, 1]} color="#6b4a32" />
			{[0.9, 1.05, 1.2, 1.32].map((y) => (
				<Box key={y} p={[0.2, y, 0.32]} s={[0.02, 0.02, 0.12]} color="#2a2a2a" shadow={false} />
			))}
		</>
	);
};

export const SETS: Record<string, React.FC<{frame: number}>> = {
	apartment: Apartment,
	supermarket_aisle: SupermarketAisle,
	supermarket_front: SupermarketFront,
	office: Office,
	stockroom: Stockroom,
	street: Street,
	forest: Forest,
	tower_floor: TowerFloor,
	system_void: SystemVoid,
};
