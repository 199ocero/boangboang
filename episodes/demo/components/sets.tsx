// The demo episode's own sets, built on the shared theme kit.
import React from 'react';
import {FLOOR, Halo, L, R, TileFloor, flick, rand, range, type SetDef} from '../../../renderer/src/theme/kit';

const LAMPS = [260, 1100, 1940];
const Buildings: React.FC<{seed: number; color: string; y0: number; win?: string}> = ({seed, color, y0, win}) => (
	<g>
		{range(16).map((i) => {
			const w = 220 + rand(seed + i) * 160, h = 260 + rand(seed + i * 3) * (FLOOR - y0);
			const x = L + i * 230;
			return (
				<g key={i}>
					<rect x={x} y={FLOOR - h} width={w} height={h} fill={color} />
					{win &&
						range(Math.floor(h / 70)).map((r) =>
							range(Math.floor(w / 60)).map((c) =>
								rand(seed * 7 + i * 31 + r * 3 + c * 11) < 0.3 ? <rect key={`${r}${c}`} x={x + 20 + c * 60} y={FLOOR - h + 30 + r * 70} width={28} height={36} fill={win} /> : null,
							),
						)}
				</g>
			);
		})}
	</g>
);

const Street: SetDef = {
	name: 'Main Street · dusk',
	back: () => (
		<g>
			<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#1c1a34" />
				<stop offset="0.6" stopColor="#5a3a5a" />
				<stop offset="1" stopColor="#c8705a" />
			</linearGradient>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="url(#dusk)" />
			<Buildings seed={11} color="#2a2236" y0={100} />
			<Buildings seed={4} color="#3a3040" y0={380} win="#ffd98a" />
			{LAMPS.map((x) => (
				<g key={x}>
					<rect x={x - 7} y={180} width={14} height={FLOOR - 170} fill="#1c1a20" />
					<path d={`M${x} 184 Q${x + 10} 150 ${x + 60} 150`} fill="none" stroke="#1c1a20" strokeWidth={10} />
				</g>
			))}
			<rect x={L} y={FLOOR} width={R - L} height={900} fill="#5a5560" />
			<rect x={L} y={FLOOR} width={R - L} height={10} fill="#6e6974" />
			{range(14).map((i) => (
				<rect key={i} x={L + i * 260} y={FLOOR} width={3} height={900} fill="#47434c" />
			))}
		</g>
	),
	lit: () => (
		<g opacity={0.7}>
			<Buildings seed={4} color="none" y0={380} win="#fff" />
		</g>
	),
	glow: ({frame}) => (
		<g>
			{LAMPS.map((x, i) => (
				<g key={x}>
					<ellipse cx={x + 60} cy={160} rx={26} ry={10} fill="#fff0c8" />
					<Halo id={`lamp${i}`} x={x + 60} y={164} r={300} color="#ffc070" a={0.35 * flick(frame, i)} />
				</g>
			))}
		</g>
	),
	light: (f) => ({
		ambient: '#4a3e56',
		caster: [1160, 160],
		lights: LAMPS.map((x, i) => ({x: x + 60, y: 500, rx: 620, ry: 820, color: '#ffd9a0', power: 0.85 * flick(f, i)})),
	}),
};

const PRODUCT = ['#c9573f', '#e0a83b', '#3f8a8b', '#7aa04a', '#e6dcc4', '#3f6fa0', '#b8665a', '#9a5ab0'];
const SupermarketAisle: SetDef = {
	name: 'FreshMart · aisle 4',
	back: () => (
		<g>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="#8a8476" />
			<rect x={L} y={150} width={R - L} height={FLOOR - 150} fill="#5a5248" />
			{[300, 460, 620, 780].map((y, r) => (
				<g key={y}>
					{range(110).map((i) => {
						const run = Math.floor(i / 4);
						const h = 70 + rand(r * 7 + run) * 60;
						return <rect key={i} x={L + 10 + i * 30} y={y - h} width={26} height={h} rx={3} fill={PRODUCT[Math.floor(rand(r * 13 + run) * PRODUCT.length)]} />;
					})}
					<rect x={L} y={y} width={R - L} height={18} fill="#b8b0a0" />
				</g>
			))}
			{range(12).map((i) => (
				<rect key={i} x={L + i * 300} y={150} width={16} height={FLOOR - 150} fill="#6e6658" />
			))}
			<TileFloor a="#a8a092" b="#bab2a4" line="#8a8274" />
		</g>
	),
	glow: ({frame}) => (
		<g>
			{[300, 960, 1620].map((x, i) => {
				const on = i !== 1 || rand(Math.floor(frame / 4)) > 0.15;
				return (
					<g key={x} opacity={on ? 1 : 0.2}>
						<rect x={x - 160} y={40} width={320} height={14} rx={7} fill="#f4f8ff" />
						<Halo id={`tube${i}`} x={x} y={48} r={340} color="#dfe8ff" a={0.25} />
					</g>
				);
			})}
		</g>
	),
	light: (f) => ({
		ambient: '#3a3834',
		caster: [960, 48],
		lights: [300, 960, 1620].map((x, i) => ({x, y: 200, rx: 760, ry: 1100, color: '#eef2ff', power: i === 1 && rand(Math.floor(f / 4)) <= 0.15 ? 0.15 : 0.85})),
	}),
};

const SupermarketFront: SetDef = {
	name: 'FreshMart · night',
	back: () => (
		<g>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="#121428" />
			<circle cx={1700} cy={60} r={46} fill="#eee6cc" />
			<rect x={-200} y={80} width={2320} height={FLOOR - 80} fill="#3a3a46" />
			<rect x={-200} y={110} width={2320} height={110} fill="#2a6e68" />
			<text x={960} y={190} textAnchor="middle" fill="#e8f4ee" style={{font: '800 74px "Helvetica Neue", Arial', letterSpacing: 18}}>
				SUPERMARKET
			</text>
			{[-120, 360, 1120, 1600].map((x) => (
				<rect key={x} x={x} y={280} width={(x === 360 ? 420 : 440)} height={FLOOR - 300} fill="#c8d4b8" />
			))}
			<rect x={820} y={300} width={280} height={FLOOR - 300} fill="#9aa898" />
			<rect x={958} y={300} width={4} height={FLOOR - 300} fill="#3a3a46" />
			<rect x={L} y={FLOOR} width={R - L} height={900} fill="#4e4a56" />
			<rect x={L} y={FLOOR} width={R - L} height={10} fill="#625e6a" />
		</g>
	),
	lit: () => <circle cx={1700} cy={60} r={46} fill="#fff" />,
	glow: () => <Halo id="store" x={960} y={560} r={900} color="#e8f2d0" a={0.12} />,
	light: () => ({
		ambient: '#262436',
		caster: [960, 560],
		lights: [{x: 960, y: 560, rx: 1500, ry: 700, color: '#eef4d8', power: 0.85}],
	}),
};

export const SETS: Record<string, SetDef> = {
	street: Street,
	supermarket_aisle: SupermarketAisle,
	supermarket_front: SupermarketFront,
};
