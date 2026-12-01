// Flat 2D cartoon person in side profile, posed by the same joint angles as actions.ts
// (0 = limb hanging down, positive = swung toward `facing`). Drawn facing +x; facing -1 mirrors.
// Origin = ground between the feet, SVG y down. `ink` draws a one-colour silhouette (cast shadows).
import React from 'react';
import type {CastMember} from '../schema';
import type {Pose} from './actions';

export const HIP = 232;
const THIGH = 118, SHIN = 116, TORSO = 160, UPPER = 88, FORE = 86, NECK = 14, HEAD_R = 62;
export const U = HIP / 1.12; // px per rig unit (pose.y was authored for a 1.12-tall hip)
/** Head centre above the ground for a pose (ignores lean; good enough to frame closeups). */
export const headY = (p: Pose) => HIP + p.y * U + TORSO + NECK + HEAD_R;
export const SEAT = HIP - 0.5 * U - 26; // stool top under the `sit` pose

const SKIN: Record<string, string> = {normal: '#e7ae85', zombie: '#8d9a86', god: '#f3d277'}; // infected: grey, bloodless, a sick green undertone
const HAIR = '#1c1819';
const PANTS = '#2a2a34';
const deg = (r: number) => (r * 180) / Math.PI;

/** Blend two #rrggbb colours. */
export const mix = (a: string, b: string, t: number) => {
	const p = (h: string, i: number) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
	return '#' + [0, 1, 2].map((i) => Math.round(p(a, i) + (p(b, i) - p(a, i)) * t).toString(16).padStart(2, '0')).join('');
};

type Look = {hair: 'messy' | 'long' | 'bun' | 'buzz'; top: 'hoodie' | 'jacket' | 'tee' | 'lab_coat' | 'scrubs' | 'gown'};
/** The cast's own hair and outfit; unset ones fall back to a stable pick from the id ("x_infected" keeps x's). */
function lookOf(cast: CastMember): Look {
	const id = cast.id.replace(/_infected$/, '');
	let h = 7;
	for (const c of id) h = (h * 31 + c.charCodeAt(0)) % 9973;
	const auto: Look = id === 'you' ? {hair: 'messy', top: 'hoodie'} : {hair: (['long', 'buzz', 'bun', 'messy', 'long'] as const)[h % 5], top: (['jacket', 'tee', 'hoodie', 'jacket'] as const)[h % 4]};
	return {hair: (cast.hair as Look['hair'] | null | undefined) ?? auto.hair, top: (cast.outfit as Look['top'] | null | undefined) ?? auto.top};
}
const COAT = '#e6e7e1'; // lab coat white, a touch warm so it isn't a glare
const GOWN = '#a9c3d4'; // patient gown, washed-out hospital blue
/** Clothes are muted toward grey: survival wear, not costumes. */
const fabric = (hex: string) => mix(hex, '#4a4a48', 0.3);

type Face = {brow: number; eye: 'dot' | 'wide' | 'shut' | 'half' | 'smile'; mouth: string; extra?: 'tear' | 'blush' | 'sweat'};
// brow > 0 tilts the nose end down (angry), < 0 up (worried). Mouths ending in Z are open (filled).
const FACES: Record<string, Face> = {
	neutral: {brow: 0, eye: 'dot', mouth: 'M-9 0 L3 0'},
	scared: {brow: -0.4, eye: 'wide', mouth: 'M-9 1 Q-3 -6 3 1 Q-3 9 -9 1 Z', extra: 'sweat'},
	angry: {brow: 0.45, eye: 'dot', mouth: 'M-10 3 Q-3 -2 4 3'},
	happy: {brow: -0.1, eye: 'smile', mouth: 'M-11 -2 Q-3 7 4 -3'},
	determined: {brow: 0.28, eye: 'dot', mouth: 'M-10 1 L3 0'},
	laughing: {brow: -0.15, eye: 'smile', mouth: 'M-11 -3 Q-3 14 5 -4 Z'},
	smirk: {brow: 0.12, eye: 'half', mouth: 'M-10 2 Q-3 2 4 -4'},
	sad: {brow: -0.35, eye: 'dot', mouth: 'M-10 4 Q-3 -3 3 4'},
	crying: {brow: -0.45, eye: 'shut', mouth: 'M-10 4 Q-3 -5 3 4', extra: 'tear'},
	surprised: {brow: -0.25, eye: 'wide', mouth: 'M-7 0 Q-2 -6 2 0 Q-2 7 -7 0 Z'},
	worried: {brow: -0.38, eye: 'dot', mouth: 'M-9 2 Q-3 -1 3 2', extra: 'sweat'},
	embarrassed: {brow: -0.2, eye: 'dot', mouth: 'M-9 1 Q-3 3 3 0', extra: 'blush'},
	confused: {brow: 0.3, eye: 'dot', mouth: 'M-9 2 Q-5 -2 -1 2 Q1 4 3 1'},
	bored: {brow: 0, eye: 'half', mouth: 'M-9 1 L3 1'},
	eyes_shut: {brow: -0.35, eye: 'shut', mouth: 'M-8 2 Q-3 -1 2 2'}, // squeezed shut: counting, bracing
};

const DARK = '#1a1314';

const Eye: React.FC<{kind: Face['eye']; zombie: boolean}> = ({kind, zombie}) => {
	if (zombie)
		// a sunken dark socket around a milky, pupil-less eye
		return (
			<>
				<ellipse cx={-1} cy={1} rx={13} ry={12} fill="#2c2a24" opacity={0.75} />
				<ellipse rx={7.5} ry={6.5} fill="#d6dacb" />
				<circle cx={2} r={2.2} fill="#b9bdb0" />
			</>
		);
	const line = {fill: 'none', stroke: DARK, strokeWidth: 3, strokeLinecap: 'round' as const};
	if (kind === 'wide')
		return (
			<>
				<ellipse rx={8} ry={10} fill="#f4efe6" stroke={DARK} strokeWidth={2} />
				<circle cx={3} r={4} fill={DARK} />
			</>
		);
	if (kind === 'shut') return <path d="M-6 0 Q0 5 6 0" {...line} />;
	if (kind === 'smile') return <path d="M-6 3 Q0 -6 6 3" {...line} />;
	return (
		<>
			<ellipse rx={5} ry={kind === 'half' ? 4 : 7} cy={kind === 'half' ? 2 : 0} fill={DARK} />
			<circle cx={1.6} cy={-2.4} r={1.6} fill="#fff" opacity={0.85} />
			<path d={kind === 'half' ? 'M-7 -2 L8 -3' : 'M-6 -10 Q1 -12 8 -9'} {...line} strokeWidth={2.4} />
		</>
	);
};

const Head: React.FC<{cast: CastMember; expression: string; ink?: string; blink?: boolean; speak?: number}> = ({cast, expression, ink, blink, speak = 0}) => {
	const look = lookOf(cast);
	const skin = ink ?? SKIN[cast.skin] ?? SKIN.normal;
	const hair = ink ?? (cast.skin === 'zombie' ? '#2a2622' : HAIR);
	const face = FACES[expression] ?? FACES.neutral;
	const zombie = cast.skin === 'zombie';
	const cap = mix(cast.color, '#1d2230', 0.55); // muted, so a white cast colour doesn't read as a bandage
	return (
		<g>
			{look.hair === 'long' && <path d="M-58 -24 Q-76 50 -54 96 Q-34 104 -16 92 L-16 10 Z" fill={hair} />}
			{look.hair === 'bun' && cast.hat === 'none' && <circle cx={-34} cy={-66} r={22} fill={hair} />}
			{/* skull, jaw, nose */}
			<path d="M-56 -6 C-58 -50 -30 -68 4 -66 C40 -64 60 -42 58 -10 L65 6 Q67 13 58 15 L57 26 Q55 50 30 58 Q0 66 -28 54 Q-54 40 -56 -6 Z" fill={skin} />
			{!ink && <ellipse cx={-10} cy={6} rx={9} ry={12} fill={mix(skin, '#000000', 0.18)} />}
			{look.hair === 'buzz' ? (
				<path d="M-57 -2 C-60 -50 -30 -69 4 -67 C34 -65 50 -52 54 -38 Q30 -46 10 -46 Q-20 -38 -36 -22 Q-46 -8 -44 10 Z" fill={hair} opacity={ink ? 1 : 0.85} />
			) : (
				<path d="M-58 8 C-68 -50 -30 -76 8 -72 C40 -70 58 -50 58 -30 Q50 -24 44 -36 Q38 -22 30 -38 Q20 -26 12 -42 Q-6 -28 -26 -34 Q-40 -16 -40 18 Z" fill={hair} />
			)}
			{look.hair === 'messy' && cast.hat === 'none' && <path d="M-46 -54 L-46 -84 L-30 -66 L-22 -92 L-8 -70 L6 -90 L14 -68 L30 -82 L32 -60 Z" fill={hair} />}
			{cast.hat === 'cap' && (
				<>
					<path d="M-64 -8 C-66 -86 56 -94 62 -20 Q0 -32 -64 -8 Z" fill={ink ?? cap} />
					<path d="M48 -28 L100 -22 Q104 -14 94 -13 L46 -17 Z" fill={ink ?? mix(cap, '#000000', 0.3)} />
				</>
			)}
			{cast.hat === 'helmet' && <path d="M-64 -4 C-70 -78 62 -86 64 -12 L50 -10 Q0 -26 -64 -4 Z" fill={ink ?? '#7b8287'} />}
			{cast.hat === 'crown' && (
				<>
					<path d="M-58 -20 C-60 -68 50 -74 56 -24 Q0 -34 -58 -20 Z" fill={hair} />
					<path d="M-36 -56 L-36 -92 L-18 -70 L0 -98 L18 -70 L34 -94 L34 -56 Z" fill={ink ?? '#e7b93b'} />
				</>
			)}
			{!ink && (
				<>
					<g transform={`translate(32 -6)`}>
						<Eye kind={blink && face.eye !== 'smile' ? 'shut' : face.eye} zombie={zombie && !blink} />
					</g>
					{(look.hair === 'long' || look.hair === 'bun') && !zombie && <path d="M38 -14 l8 -6 M40 -10 l9 -3" stroke={DARK} strokeWidth={2.4} strokeLinecap="round" />}
					<line x1={-11} x2={11} transform={`translate(32 ${face.brow < -0.15 ? -27 : -22}) rotate(${deg(face.brow) * 0.8})`} stroke={hair} strokeWidth={5} strokeLinecap="round" />
					{speak > 0.12 ? (
						<ellipse cx={44} cy={33} rx={6 + speak * 2} ry={2 + speak * 7} fill="#3a1a1c" stroke={DARK} strokeWidth={2} />
					) : (
					<path d={zombie ? 'M-13 -3 Q-3 3 6 -3 Q4 15 -4 17 Q-12 14 -13 -3 Z' : face.mouth} transform="translate(48 32)" fill={face.mouth.endsWith('Z') || zombie ? (zombie ? '#1e0a0a' : '#3a1a1c') : 'none'} stroke={DARK} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
					)}
					{face.extra === 'blush' && <ellipse cx={26} cy={18} rx={12} ry={6} fill="#e0605a" opacity={0.45} />}
					{face.extra === 'tear' && <path d="M30 8 Q24 22 30 26 Q36 22 30 8 Z" fill="#8fc6ef" />}
					{face.extra === 'sweat' && <path d="M-26 -40 Q-34 -24 -26 -20 Q-18 -24 -26 -40 Z" fill="#bfe3f7" />}
					{zombie && (
							<>
								{/* dark veins, a torn cheek, blood run from the mouth down the chin */}
								<path d="M-30 20 L-18 30 L-22 40 M-34 -8 L-22 -2 L-26 8" stroke="#4e5a46" strokeWidth={3} fill="none" />
								<path d="M18 14 l14 6 M20 20 l10 5" stroke="#6e1a18" strokeWidth={3} />
								<path d="M40 44 Q42 58 38 66 Q46 60 50 46 Z" fill="#7a1616" />
								<circle cx={36} cy={70} r={3} fill="#7a1616" />
							</>
						)}
				</>
			)}
		</g>
	);
};

/** Two-segment limb: hinge at (x, y), `a` at the root, `b` at the middle joint. */
const Limb: React.FC<{x: number; y: number; a: number; b: number; l1: number; l2: number; top: React.ReactNode; bottom: React.ReactNode; end?: React.ReactNode}> = ({x, y, a, b, l1, l2, top, bottom, end}) => (
	<g transform={`translate(${x} ${y}) rotate(${-deg(a)})`}>
		{top}
		<g transform={`translate(0 ${l1}) rotate(${-deg(b)})`}>
			{bottom}
			{end && <g transform={`translate(0 ${l2}) rotate(${deg(a + b)})`}>{end}</g>}
		</g>
	</g>
);
const seg = (l: number, w: number, color: string, from = 0) => <line y1={from} y2={l} stroke={color} strokeWidth={w} strokeLinecap="round" />;

/** `hold`: what the near hand carries (drawn at the hand, upright). `cover`: a blanket over a sleeper. */
export const Person: React.FC<{cast: CastMember; pose: Pose; facing: 1 | -1; expression: string; ink?: string; scale?: number; blink?: boolean; speak?: number; hold?: React.ReactNode; cover?: boolean}> = ({cast, pose, facing, expression, ink, scale = 1, blink, speak, hold, cover}) => {
	const look = lookOf(cast);
	const skin = ink ?? SKIN[cast.skin] ?? SKIN.normal;
	const dirty = (c: string) => (cast.skin === 'zombie' ? mix(c, '#5a5a48', 0.35) : c);
	const cloth = dirty(look.top === 'lab_coat' ? COAT : look.top === 'gown' ? GOWN : look.top === 'jacket' ? mix(fabric(cast.color), '#000000', 0.25) : fabric(cast.color));
	const shirt = ink ?? cloth;
	const shade = ink ?? mix(cloth, '#000000', 0.22);
	const long = !['tee', 'scrubs', 'gown'].includes(look.top);
	// scrubs come as a set; a gown shows pyjama legs; everyone else wears dark trousers
	const pants = ink ?? (look.top === 'scrubs' ? mix(cloth, '#000000', 0.12) : look.top === 'gown' ? dirty('#8ea9bb') : cast.skin === 'zombie' ? '#3a3a36' : PANTS);
	const under = ink ?? fabric(cast.color); // what shows at a lab coat's open front: their own colour
	const far = (c: string) => (ink ? ink : mix(c, '#000000', 0.38)); // far-side limbs sit in shade
	const sole = ink ?? '#1b1718';

	const foot = (s: string) => (
		<>
			<path d="M-14 -8 Q-18 8 -6 9 L32 9 Q40 4 30 -3 L10 -10 Z" fill={s} />
			<rect x={-20} y={7} width={60} height={8} rx={4} fill={sole} />
		</>
	);
	const leg = (side: 'l' | 'r') => {
		const c = side === 'l' ? far(pants) : pants;
		const s = side === 'l' ? far(skin) : skin;
		return <Limb x={side === 'l' ? -6 : 6} y={0} a={pose[`${side}h`]} b={pose[`${side}k`]} l1={THIGH} l2={SHIN} top={seg(THIGH, 54, c)} bottom={seg(SHIN - 8, 44, c)} end={foot(s)} />;
	};
	const arm = (side: 'l' | 'r') => {
		const sh = side === 'l' ? far(shirt) : shirt;
		const s = side === 'l' ? far(skin) : skin;
		const fore = FORE * Math.max(0.2, pose[`${side}f`] ?? 1); // foreshortened when it points at the camera
		return (
			<Limb
				x={side === 'l' ? -8 : 2}
				y={-TORSO + 14}
				a={pose[`${side}s`]}
				b={pose[`${side}e`]}
				l1={UPPER}
				l2={fore}
				top={long ? seg(UPPER, 34, sh) : <>{seg(UPPER, 26, s)}{seg(38, 42, sh)}</>}
				bottom={long ? <>{seg(Math.max(fore - 8, 4), 30, sh)}{seg(Math.max(fore - 8, 4), 32, side === 'l' ? far(shade) : shade, Math.max(fore - 20, 0))}</> : seg(Math.max(fore - 6, 4), 24, s)}
				end={
					<>
						{side === 'r' && hold && <g style={ink ? {filter: ink === '#ffffff' ? 'brightness(0) invert(1)' : 'brightness(0)'} : undefined}>{hold}</g>}
						<circle cy={-4} r={14} fill={s} />
						{/* thumb, so a hand reads as a hand */}
						<ellipse cx={9} cy={-12} rx={5} ry={8} transform="rotate(-30 9 -12)" fill={s} />
					</>
				}
			/>
		);
	};

	// a blanket over a sleeper, hip frame: feet at +HIP, front (+x) faces up once they lie back
	const blanket = cover && (
		<g>
			<path d={`M-50 ${HIP + 18} L54 ${HIP + 18} Q66 ${HIP - 24} 44 ${HIP - 50} L40 10 Q58 -40 52 -104 L-50 -104 Z`} fill={ink ?? '#6f8aa6'} />
			{!ink && <path d={`M-50 -104 L52 -104 L54 -82 L-50 -82 Z`} fill="#dfe3e6" />}
			{!ink && <path d={`M30 ${HIP - 60} Q40 60 30 -30`} fill="none" stroke="#7a8d9b" strokeWidth={4} strokeLinecap="round" />}
		</g>
	);

	const torso = `M-36 8 L34 8 C42 -50 46 -110 32 -${TORSO - 10} Q18 -${TORSO + 6} -4 -${TORSO + 6} Q-34 -${TORSO + 2} -40 -${TORSO - 20} C-46 -90 -42 -40 -36 8 Z`;
	return (
		<g transform={`scale(${facing * scale} ${scale}) rotate(${-deg(pose.rot)})`}>
			<g transform={`translate(0 ${-(HIP + pose.y * U)})`}>
				<g transform={`rotate(${deg(pose.lean)})`}>{arm('l')}</g>
				{leg('l')}
				{leg('r')}
				<g transform={`rotate(${deg(pose.lean)})`}>
					<rect x={-6} y={-TORSO - NECK - 8} width={22} height={NECK + 22} fill={skin} />
					<path d={torso} fill={shirt} />
					{!ink && <path d="M-36 8 L34 8 L35 -4 L-37 -4 Z" fill={shade} />}
					{!ink && look.top === 'hoodie' && (
						<>
							<path d="M-6 -50 L30 -50 Q36 -28 34 -12" fill="none" stroke={shade} strokeWidth={4} strokeLinecap="round" />
							<path d={`M-40 -${TORSO - 14} Q-30 -${TORSO + 10} 0 -${TORSO + 6}`} fill="none" stroke={shade} strokeWidth={10} strokeLinecap="round" />
							<path d={`M22 -${TORSO - 2} L24 -112 M30 -${TORSO - 6} L32 -116`} stroke="#d9d4c8" strokeWidth={3} strokeLinecap="round" />
						</>
					)}
					{!ink && look.top === 'jacket' && (
						<>
							<path d={`M26 -${TORSO - 4} Q38 -100 36 6 L28 6 Q30 -90 20 -${TORSO - 6} Z`} fill={mix(fabric(cast.color), '#ffffff', 0.25)} />
							<path d={`M26 -${TORSO - 6} L28 4`} stroke={mix(cloth, '#000000', 0.5)} strokeWidth={2} />
							<path d={`M-30 -${TORSO - 2} L4 -${TORSO + 8} L14 -${TORSO - 14} Z`} fill={shade} />
						</>
					)}
					{!ink && look.top === 'tee' && <path d={`M4 -${TORSO + 4} Q16 -${TORSO - 10} 26 -${TORSO}`} fill="none" stroke={shade} strokeWidth={4} />}
					{(look.top === 'lab_coat' || look.top === 'gown') && (
						// the coat / gown hangs past the hips over the thighs
						<path d={look.top === 'gown' ? 'M-40 -6 L36 -6 L40 96 L-42 96 Z' : 'M-40 -6 L36 -6 L46 112 L-48 112 Z'} fill={shirt} />
					)}
					{!ink && look.top === 'lab_coat' && (
						<>
							<path d={`M6 -${TORSO + 4} L32 -${TORSO - 6} L22 -${TORSO - 58} Z`} fill={under} />
							<path d={`M6 -${TORSO + 4} L22 -${TORSO - 58} L30 108`} fill="none" stroke={shade} strokeWidth={3} />
							<path d={`M32 -${TORSO - 6} L22 -${TORSO - 58}`} stroke={shade} strokeWidth={3} />
							<rect x={-20} y={-96} width={26} height={22} rx={2} fill={shade} opacity={0.5} />
							<rect x={-14} y={-104} width={4} height={14} fill="#2f3a8a" />
							{/* ID badge on the pocket */}
							<rect x={-24} y={-80} width={18} height={24} rx={2} fill="#f6f6f2" />
							<rect x={-24} y={-80} width={18} height={6} rx={2} fill="#2f5d86" />
							<rect x={-36} y={40} width={22} height={26} rx={2} fill={shade} opacity={0.4} />
							<path d="M-46 110 L44 110" stroke={shade} strokeWidth={4} />
						</>
					)}
					{!ink && look.top === 'scrubs' && (
						<>
							<path d={`M6 -${TORSO + 4} L26 -${TORSO - 2} L16 -${TORSO - 30} Z`} fill={skin} />
							<path d={`M6 -${TORSO + 4} L16 -${TORSO - 30} L26 -${TORSO - 2}`} fill="none" stroke={shade} strokeWidth={4} />
							<rect x={-22} y={-104} width={26} height={22} rx={2} fill={shade} opacity={0.6} />
							{/* lanyard and badge */}
							<path d={`M10 -${TORSO - 6} Q2 -110 -8 -86`} fill="none" stroke="#2f5d86" strokeWidth={3} />
							<rect x={-16} y={-88} width={18} height={24} rx={2} fill="#f6f6f2" />
						</>
					)}
					{!ink && cast.skin === 'zombie' && (
						<g fill="#5e1212" opacity={0.85}>
							<path d={`M10 -${TORSO - 4} q14 30 6 64 q-10 -20 -18 -10 q4 -30 12 -54 Z`} />
							<ellipse cx={-14} cy={-60} rx={12} ry={8} />
							<circle cx={22} cy={-40} r={5} />
							<path d="M-36 8 l10 -12 l8 12 l10 -10 l8 10 l10 -12 l8 12" fill="none" stroke={shade} strokeWidth={4} />
						</g>
					)}
					{!ink && look.top === 'gown' && (
						<g fill={shade} opacity={0.55}>
							{[-80, -40, 0, 40, 80].flatMap((y, r) => [-24, 0, 24].map((x) => <circle key={`${r}${x}`} cx={x + (r % 2) * 12} cy={y} r={3} />))}
						</g>
					)}
					{blanket}
					<g transform={`translate(6 ${-TORSO - NECK}) rotate(${deg(pose.head)}) translate(0 ${-HEAD_R + 6})`}>
						<Head cast={cast} expression={expression} ink={ink} blink={blink} speak={speak} />
					</g>
					{arm('r')}
				</g>
			</g>
		</g>
	);
};

/** Small wooden stool, drawn under an actor who sits. */
export const Stool: React.FC<{ink?: string; facing?: 1 | -1}> = ({ink}) => {
	const wood = ink ?? '#8a5a36';
	const dark = ink ?? '#5e3a22';
	return (
		<g>
			<rect x={-58} y={-SEAT} width={130} height={16} rx={3} fill={wood} />
			<rect x={-48} y={-SEAT + 14} width={12} height={SEAT - 14} fill={dark} />
			<rect x={50} y={-SEAT + 14} width={12} height={SEAT - 14} fill={dark} />
			<rect x={-48} y={-SEAT * 0.45} width={110} height={8} fill={dark} />
		</g>
	);
};
