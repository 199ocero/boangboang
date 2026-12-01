// The YouTube thumbnail for "The Hospital Locks Down": drawn larger than life, not a frame of the film.
// One huge threat (Dee, infected, pressed to the porthole, staring straight out), one huge scared face (you,
// shielding Theo), red against cold blue, the chain between them, 2-3 huge words and an arrow.
import React from 'react';
import {Person, range, sample, type ThumbDef} from '../../../renderer/src/theme/kit';

const P = {x: 1400, y: 470}; // the porthole's centre
const R = 300; // glass radius

const Face: React.FC = () => (
	<g transform={`translate(${P.x} ${P.y + 40})`}>
		{/* purple scrubs at the bottom of the glass: it's Nurse Dee */}
		<path d="M-260 330 Q-200 170 -60 150 L60 150 Q200 170 260 330 Z" fill="#5a2e86" />
		<path d="M-40 150 L0 210 L40 150 Z" fill="#8d9a86" />
		{/* long dark hair behind */}
		<path d="M-190 -60 Q-230 160 -170 260 L-110 240 Q-150 80 -120 -40 Z M190 -60 Q230 160 170 260 L110 240 Q150 80 120 -40 Z" fill="#141010" />
		{/* the face: grey, bloodless, hollow-cheeked */}
		<ellipse rx={175} ry={205} fill="#9ca891" />
		<path d="M-175 0 Q-160 150 -60 200 Q-130 120 -140 0 Z" fill="#7b8872" />
		<path d="M175 0 Q160 150 60 200 Q130 120 140 0 Z" fill="#7b8872" />
		<path d="M-180 -40 Q-170 -230 0 -225 Q170 -230 180 -40 Q120 -150 0 -130 Q-120 -150 -180 -40 Z" fill="#141010" />
		{/* veins crawling out of the sockets */}
		<g stroke="#4f5c47" strokeWidth={5} fill="none" strokeLinecap="round">
			<path d="M-110 -30 L-150 -70 L-160 -110 M-120 30 L-160 60" />
			<path d="M110 -30 L150 -80 M120 30 L165 70 L170 110" />
		</g>
		{/* sunken sockets and milky, pupil-less eyes that glow */}
		{[-70, 70].map((x) => (
			<g key={x}>
				<ellipse cx={x} cy={-10} rx={62} ry={48} fill="#231e1a" />
				<ellipse cx={x} cy={-8} rx={44} ry={32} fill="#f2f6e8" opacity={0.25} filter="url(#thGlow)" />
				<ellipse cx={x} cy={-8} rx={34} ry={25} fill="#e9eddf" />
				<circle cx={x + 4} cy={-6} r={9} fill="#c3c8b8" />
				<path d={`M${x - 34} -18 Q${x} -34 ${x + 34} -18`} stroke="#231e1a" strokeWidth={6} fill="none" />
			</g>
		))}
		<path d="M-12 50 L-22 76 M12 50 L22 76" stroke="#3b3a30" strokeWidth={6} strokeLinecap="round" />
		{/* the mouth, open too wide, broken teeth, blood running off the chin */}
		<ellipse cx={0} cy={135} rx={78} ry={56} fill="#160505" />
		{range(6).map((i) => (
			<path key={i} d={`M${-60 + i * 22} 92 l9 ${18 + (i % 3) * 6} l9 ${-18 - (i % 3) * 6} Z`} fill="#d8cfa6" />
		))}
		{range(4).map((i) => (
			<path key={`b${i}`} d={`M${-40 + i * 24} 182 l10 -${14 + (i % 2) * 8} l10 ${14 + (i % 2) * 8} Z`} fill="#c9bf96" />
		))}
		<path d="M-60 160 Q-70 230 -56 280 Q-46 230 -40 180 Z M50 170 Q58 220 50 250 Q66 220 66 170 Z" fill="#9e1414" />
		<path d="M-20 188 Q-14 250 -22 300 Q-4 250 -2 190 Z" fill="#7a0e0e" />
	</g>
);

const Porthole: React.FC = () => (
	<g>
		<defs>
			<clipPath id="thGlass">
				<circle cx={P.x} cy={P.y} r={R} />
			</clipPath>
			<radialGradient id="thRed" cx="50%" cy="20%" r="70%">
				<stop offset="0" stopColor="#d01818" stopOpacity={0.95} />
				<stop offset="0.55" stopColor="#5a0808" stopOpacity={0.9} />
				<stop offset="1" stopColor="#0a0404" />
			</radialGradient>
			<filter id="thGlow" x="-50%" y="-50%" width="200%" height="200%">
				<feGaussianBlur stdDeviation={14} />
			</filter>
		</defs>
		{/* red emergency light bleeding through the door onto our side */}
		<circle cx={P.x} cy={P.y} r={R + 260} fill="#c4161b" opacity={0.28} filter="url(#thGlow)" />
		<circle cx={P.x} cy={P.y} r={R + 46} fill="#1a2328" />
		{range(12).map((i) => {
			const a = (i / 12) * Math.PI * 2;
			return <circle key={i} cx={P.x + Math.cos(a) * (R + 24)} cy={P.y + Math.sin(a) * (R + 24)} r={9} fill="#5d6c72" />;
		})}
		<g clipPath="url(#thGlass)">
			<rect x={P.x - R} y={P.y - R} width={R * 2} height={R * 2} fill="url(#thRed)" />
			<Face />
			{/* a grey hand clawing at the glass, fingers splayed, dragging blood down it */}
			<g transform={`translate(${P.x - 200} ${P.y + 10})`}>
				{[-38, -14, 10, 34].map((deg, i) => {
					const r = (deg * Math.PI) / 180, len = 92 - Math.abs(i - 1.5) * 10;
					const tx = Math.sin(r) * len, ty = -Math.cos(r) * len;
					return (
						<g key={i}>
							<path d={`M${tx} ${ty} q${4 + i * 3} 90 ${-6 + i * 4} ${170 + i * 22}`} stroke="#8e1010" strokeWidth={12} strokeLinecap="round" fill="none" opacity={0.9} />
							<line x1={tx * 0.35} y1={ty * 0.35} x2={tx} y2={ty} stroke="#9ca891" strokeWidth={20} strokeLinecap="round" />
							{/* curled, dark nails */}
							<circle cx={tx + Math.sin(r) * 6} cy={ty - Math.cos(r) * 6} r={8} fill="#3a3a2e" />
						</g>
					);
				})}
				<line x1={18} y1={18} x2={70} y2={-10} stroke="#9ca891" strokeWidth={20} strokeLinecap="round" />
				<ellipse cx={0} cy={22} rx={44} ry={48} fill="#9ca891" />
				<path d="M-24 6 q24 14 46 0 M-18 34 q20 10 38 0" stroke="#7b8872" strokeWidth={4} fill="none" />
			</g>
			{/* fog from its breath, a glare, and cracks */}
			<ellipse cx={P.x} cy={P.y + 190} rx={150} ry={70} fill="#e8eef0" opacity={0.12} filter="url(#thGlow)" />
			<path d={`M${P.x - 230} ${P.y - 150} Q${P.x - 120} ${P.y - 260} ${P.x + 40} ${P.y - 275}`} stroke="#ffffff" strokeWidth={22} opacity={0.12} fill="none" strokeLinecap="round" />
			<g stroke="#f4f7f8" strokeWidth={3} opacity={0.55} fill="none">
				<path d={`M${P.x + 150} ${P.y - 170} l-70 40 l-40 -10 M${P.x + 150} ${P.y - 170} l20 80 l60 30 M${P.x + 150} ${P.y - 170} l60 -40 M${P.x + 150} ${P.y - 170} l-10 -70`} />
			</g>
		</g>
		<circle cx={P.x} cy={P.y} r={R} fill="none" stroke="#0e1416" strokeWidth={14} />
	</g>
);

/** Two bike locks and a heavy chain slung across the door, between it and us. */
const Chain: React.FC = () => (
	<g>
		{range(22).map((i) => {
			const u = i / 21;
			const x = 900 + u * 1080, y = 880 + Math.sin(u * Math.PI) * 70 - u * 60;
			return <ellipse key={i} cx={x} cy={y} rx={i % 2 ? 34 : 16} ry={i % 2 ? 18 : 30} fill="none" stroke={i % 2 ? '#b9b9ae' : '#8f8f86'} strokeWidth={13} />;
		})}
		<g transform="translate(1250 930) rotate(-6)">
			<path d="M-55 0 v-110 a55 55 0 0 1 110 0 v110" fill="none" stroke="#cfd3d3" strokeWidth={22} strokeLinecap="round" />
			<rect x={-85} y={-10} width={170} height={64} rx={14} fill="#f0c437" />
			<rect x={-85} y={32} width={170} height={22} rx={8} fill="#b38c1f" />
			<circle cx={50} cy={20} r={11} fill="#3a3220" />
		</g>
	</g>
);

export const THUMBNAIL: ThumbDef = ({cast, title, sub}) => {
	const you = cast.find((c) => c.id === 'you')!;
	const theo = cast.find((c) => c.id === 'theo')!;
	const recoil = {...sample('turn_scared', 99), head: -0.22};
	const [first, ...rest] = title.split(' ');
	return (
		<div style={{position: 'absolute', inset: 0, background: '#071014', overflow: 'hidden'}}>
			<svg width={1920} height={1080} viewBox="0 0 1920 1080" style={{position: 'absolute'}}>
				<defs>
					<linearGradient id="thWall" x1="0" y1="0" x2="1" y2="0">
						<stop offset="0" stopColor="#0b1a20" />
						<stop offset="1" stopColor="#1b3440" />
					</linearGradient>
				</defs>
				<rect width={1920} height={1080} fill="url(#thWall)" />
				{/* the fire door */}
				<rect x={880} y={-20} width={1100} height={1120} fill="#2c4651" />
				<rect x={880} y={-20} width={26} height={1120} fill="#17262c" />
				<rect x={1396} y={-20} width={8} height={130} fill="#1c2e35" />
				<Porthole />
				<Chain />
				{/* Theo behind you, then you, recoiling from the door: big, close to the lens */}
				<g transform="translate(290 1320) scale(1.4)">
					<Person cast={theo} pose={{...sample('shiver', 2), head: -0.1}} facing={1} expression="scared" />
				</g>
				<g transform="translate(600 1340) scale(1.85)">
					<Person cast={you} pose={recoil} facing={1} expression="scared" />
				</g>
				{/* the red light catches their faces */}
				<rect x={0} y={0} width={1920} height={1080} fill="#ff2a1f" opacity={0.07} />
				{/* an arrow from the words to the face */}
				<path d="M780 300 Q960 250 1060 360" stroke="#000" strokeWidth={34} fill="none" strokeLinecap="round" />
				<path d="M780 300 Q960 250 1060 360" stroke="#ff2a1f" strokeWidth={20} fill="none" strokeLinecap="round" />
				<path d="M1010 330 L1092 400 L1000 410 Z" fill="#ff2a1f" stroke="#000" strokeWidth={8} strokeLinejoin="round" />
			</svg>
			<div style={{position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 80% 80% at 55% 50%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.65) 100%)'}} />
			<div style={{position: 'absolute', left: 54, top: 40, font: '400 196px Impact, "DIN Condensed", "Arial Black", sans-serif', lineHeight: 0.9, letterSpacing: 2, textTransform: 'uppercase'}}>
				<div style={{color: '#ffffff', WebkitTextStroke: '12px #000', paintOrder: 'stroke', textShadow: '0 8px 0 #000, 0 14px 40px rgba(0,0,0,0.9)'}}>{first}</div>
				<div style={{color: '#ff2a1f', WebkitTextStroke: '12px #000', paintOrder: 'stroke', textShadow: '0 8px 0 #000, 0 0 60px rgba(255,40,30,0.6)'}}>{rest.join(' ')}</div>
			</div>
			{sub && (
				<div style={{position: 'absolute', right: 48, top: 40, padding: '10px 24px', background: '#ffd21f', color: '#000', font: '400 70px Impact, "DIN Condensed", sans-serif', letterSpacing: 2, border: '6px solid #000', transform: 'rotate(3deg)'}}>{sub}</div>
			)}
		</div>
	);
};
