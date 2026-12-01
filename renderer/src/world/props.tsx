// Flat 2D props, drawn just behind the actors. Origin = ground at the prop's x.
import React from 'react';
import {sample} from '../rig/actions';
import {Person} from '../rig/Person';
import {rand} from '../theme/kit';

const Wheel: React.FC<{x: number; r: number}> = ({x, r}) => <circle cx={x} cy={-r} r={r} fill="#1e1c20" stroke="#4a4850" strokeWidth={r * 0.35} />;

const Cart: React.FC = () => (
	<g>
		<path d="M-110 -250 L120 -250 L100 -110 L-80 -110 Z" fill="#8a949a" opacity={0.25} />
		<g stroke="#9aa4aa" strokeWidth={5} fill="none">
			<path d="M-110 -250 L120 -250 L100 -110 L-80 -110 Z" />
			{[-60, -10, 40, 90].map((x) => (
				<line key={x} x1={x} y1={-250} x2={x * 0.9} y2={-110} />
			))}
			<line x1={-100} y1={-180} x2={110} y2={-180} />
			<path d="M-110 -250 L-150 -290 L-170 -290" strokeWidth={8} />
			<path d="M-80 -110 L-70 -40 L100 -40 L100 -110" />
		</g>
		<rect x={-180} y={-298} width={34} height={14} rx={5} fill="#c9573f" />
		<Wheel x={-60} r={16} />
		<Wheel x={90} r={16} />
	</g>
);

const Crate: React.FC = () => (
	<g>
		<rect x={-70} y={-130} width={140} height={130} fill="#a07a50" />
		{[-118, -78, -38].map((y) => (
			<rect key={y} x={-70} y={y} width={140} height={6} fill="#7a5a38" />
		))}
		<path d="M-66 -4 L66 -126" stroke="#7a5a38" strokeWidth={10} />
		<rect x={-70} y={-130} width={140} height={130} fill="none" stroke="#6a4a2c" strokeWidth={8} />
	</g>
);

const Barricade: React.FC = () => (
	<g>
		{[-110, 110].map((x) => (
			<rect key={x} x={x - 12} y={-260} width={24} height={260} fill="#5e4430" />
		))}
		{[-60, -140, -215].map((y, i) => (
			<rect key={y} x={-170} y={y - 18} width={340} height={36} rx={4} transform={`rotate(${(i - 1) * 6} 0 ${y})`} fill={i % 2 ? '#9a7450' : '#8a6644'} />
		))}
	</g>
);

const Car: React.FC = () => (
	<g>
		<path d="M-270 -60 L-270 -120 Q-260 -140 -200 -146 L-120 -150 L-60 -220 L120 -222 L190 -150 L250 -140 Q275 -130 274 -100 L274 -60 Z" fill="#9a3a30" />
		<path d="M-44 -206 L106 -208 L160 -152 L-90 -150 Z" fill="#1e2630" />
		<rect x={28} y={-208} width={10} height={58} fill="#9a3a30" />
		<rect x={240} y={-130} width={30} height={16} rx={4} fill="#f0e2b8" />
		<rect x={-270} y={-120} width={18} height={18} rx={3} fill="#b02a20" />
		<Wheel x={-160} r={46} />
		<Wheel x={170} r={46} />
	</g>
);

const DULL = ['#6f6658', '#56656e', '#7d6f52', '#635670', '#6e524a', '#4f5f4a'];
const ZombieCrowd: React.FC<{frame: number}> = ({frame}) => (
	<g style={{filter: 'brightness(0.6) saturate(0.8)'}}>
		{Array.from({length: 9}, (_, i) => {
			const r = rand(i + 41);
			const idle = sample('idle', frame * (0.6 + r) + i * 17);
			return (
				<g key={i} transform={`translate(${-420 + i * 105 + r * 40} ${-6 - rand(i + 3) * 14})`}>
					<Person
						cast={{id: `z${i}`, name: '', hat: 'none', skin: 'zombie', color: DULL[i % DULL.length]}}
						pose={{...idle, ls: 1.4 + r * 0.25, le: 0.15, rs: 1.3 + Math.sin(frame * 0.1 + i) * 0.1, re: 0.2, lean: 0.15 + r * 0.1, head: 0.2 * Math.sin(frame * 0.07 + i)}}
						facing={r > 0.3 ? 1 : -1}
						expression="neutral"
						scale={0.78 + r * 0.12}
					/>
				</g>
			);
		})}
	</g>
);

export const Prop: React.FC<{kind: string; frame: number}> = ({kind, frame}) => (
	<>
		{kind === 'cart' && <Cart />}
		{kind === 'crate' && <Crate />}
		{kind === 'barricade' && <Barricade />}
		{kind === 'car' && <Car />}
		{kind === 'zombie_crowd' && <ZombieCrowd frame={frame} />}
	</>
);
