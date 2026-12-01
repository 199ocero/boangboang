// St. Aldric's Hospital: this episode's own sets, built on the shared theme kit (renderer/src/theme/kit.tsx).
// World pixels, y down: the wide shot frames x 0..1920; actors stand on GROUND; actor x (-7..7) maps through X().
// Layout notes for the stager are in episode.json `locations`.
import React from 'react';
import {FLOOR, Halo, L, R, SEAT, TileFloor, X, flick, rand, range, type SetDef} from '../../../renderer/src/theme/kit';

// ---------------------------------------------------------------- shared hospital pieces

const WALL = '#8b978f';
const DADO = '#6c7a73';

/** Institutional wall: pale green-grey, darker dado, cream bumper rail, skirting. */
const HospitalWall: React.FC<{top?: string; low?: string}> = ({top = WALL, low = DADO}) => (
	<g>
		<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill={top} />
		<rect x={L} y={560} width={R - L} height={FLOOR - 560} fill={low} />
		<rect x={L} y={546} width={R - L} height={16} rx={3} fill="#c8c1ae" />
		<rect x={L} y={FLOOR - 18} width={R - L} height={18} fill="#3d4642" />
	</g>
);

const Lino: React.FC = () => (
	<g>
		<TileFloor a="#56605a" b="#5d6862" line="#48514c" />
		{range(70).map((i) => (
			<rect key={i} x={L + rand(i * 3) * (R - L)} y={FLOOR + 8 + rand(i + 9) * 300} width={3} height={3} fill="#7a857f" opacity={0.5} />
		))}
	</g>
);

/** Ceiling light panel (drawn in `glow`). */
const Panel: React.FC<{x: number; on?: number; id: string}> = ({x, on = 1, id}) => (
	<g opacity={0.25 + 0.75 * on}>
		<rect x={x - 170} y={20} width={340} height={16} rx={4} fill="#eef4ff" />
		<Halo id={id} x={x} y={30} r={320} color="#dfe9ff" a={0.22 * on} />
	</g>
);

const Exit: React.FC<{x: number; y: number}> = ({x, y}) => (
	<g>
		<rect x={x - 62} y={y} width={124} height={44} rx={4} fill="#2db567" />
		<text x={x} y={y + 33} textAnchor="middle" fill="#effff4" style={{font: '800 28px "Helvetica Neue", Arial', letterSpacing: 4}}>
			EXIT
		</text>
	</g>
);

/** The visitor's side of the room: a vinyl recliner to sit in, folded flat to sleep on. */
const VisitorChair: React.FC<{ink?: string; facing: 1 | -1; lying?: boolean}> = ({ink, facing, lying}) => {
	const c = (hex: string) => ink ?? hex;
	return (
		<g transform={`scale(${facing} 1)`}>
			{lying ? (
				<>
					<rect x={-520} y={-SEAT - 4} width={590} height={30} rx={12} fill={c('#5d7f86')} />
					<rect x={-520} y={-SEAT + 24} width={590} height={10} fill={c('#3e5257')} />
					<path d={`M-500 ${-SEAT - 4} Q-506 ${-SEAT - 40} -450 ${-SEAT - 38} L-400 ${-SEAT - 32} Q-384 ${-SEAT - 16} -394 ${-SEAT - 4} Z`} fill={c('#e6e8e2')} />
				</>
			) : (
				<>
					<rect x={-70} y={-SEAT - 4} width={130} height={30} rx={12} fill={c('#5d7f86')} />
					<path d={`M-86 ${-SEAT + 10} L-64 ${-SEAT - 190} L-34 ${-SEAT - 188} L-48 ${-SEAT + 10} Z`} fill={c('#557379')} />
					<rect x={-84} y={-SEAT - 40} width={20} height={14} rx={6} fill={c('#3e5257')} />
				</>
			)}
			<rect x={-60} y={-SEAT + 24} width={12} height={SEAT - 24} fill={c('#3a3e40')} />
			<rect x={40} y={-SEAT + 24} width={12} height={SEAT - 24} fill={c('#3a3e40')} />
			{lying && <rect x={-470} y={-SEAT + 24} width={12} height={SEAT - 24} fill={c('#3a3e40')} />}
		</g>
	);
};

/** Ward 3's seat: Theo's bed is a fixed prop (`theo_bed`, details.tsx) he sits and lies on; anyone else gets the recliner. */
const Bed: React.FC<{ink?: string; facing: 1 | -1; id?: string; lying?: boolean}> = ({ink, facing, id, lying}) =>
	id === 'theo' ? null : <VisitorChair ink={ink} facing={facing} lying={lying} />;

/** The helicopter's canvas jump seat (roof set: they sit inside the cabin). */
const JumpSeat: React.FC<{ink?: string; facing: 1 | -1}> = ({ink, facing}) => (
	<g transform={`scale(${facing} 1)`}>
		<rect x={-80} y={-SEAT - 4} width={150} height={22} rx={6} fill={ink ?? '#4a5468'} />
		<rect x={-92} y={-SEAT - 200} width={22} height={210} rx={6} fill={ink ?? '#3a4252'} />
		<rect x={-60} y={-SEAT + 18} width={10} height={SEAT - 18} fill={ink ?? '#2a303c'} />
		<rect x={46} y={-SEAT + 18} width={10} height={SEAT - 18} fill={ink ?? '#2a303c'} />
	</g>
);

// ---------------------------------------------------------------- Ward 3: Theo's side room at night

const FIRE = X(-4.2); // fire doors, left
const HEADWALL = X(1.2);

const Ward3: SetDef = {
	name: "Ward 3 · St. Aldric's",
	back: ({frame}) => (
		<g>
			<HospitalWall />
			{/* fire doors: the locks, chain and bar bracket get fitted on day 4 (details.tsx) */}
			<rect x={FIRE - 190} y={180} width={380} height={FLOOR - 180} fill="#4a5658" />
			{[-1, 1].map((s) => (
				<g key={s}>
					<rect x={FIRE + (s < 0 ? -176 : 4)} y={196} width={172} height={FLOOR - 200} fill="#6f8a94" />
					<circle cx={FIRE + s * 90} cy={360} r={42} fill="#2a3a44" stroke="#4f646c" strokeWidth={8} />
					<rect x={FIRE + (s < 0 ? -150 : 24)} y={520} width={126} height={18} rx={8} fill="#b9c2c4" />
				</g>
			))}
			{/* magnetic lock housing on the head of the doors (its armature + LED are the `maglock` detail) */}
			<rect x={FIRE - 120} y={180} width={240} height={30} rx={4} fill="#9aa2a4" />
			<Exit x={FIRE + 290} y={150} />
			{/* window with half-open blinds over the city */}
			<rect x={HEADWALL - 520} y={150} width={330} height={330} fill="#1a2433" />
			{range(14).map((i) => (
				<rect key={i} x={HEADWALL - 516 + i * 23.5} y={150} width={14} height={330} fill="#aeb4ac" opacity={0.55} />
			))}
			<rect x={HEADWALL - 530} y={140} width={350} height={12} fill="#c8c1ae" />
			{/* headwall: gas outlets, call button, bedside light, chart */}
			<rect x={HEADWALL - 90} y={300} width={340} height={70} rx={8} fill="#c9c4b6" />
			{[0, 60, 120].map((dx, i) => (
				<circle key={dx} cx={HEADWALL - 40 + dx} cy={335} r={12} fill={['#3c6fb4', '#e8e8e8', '#2e2e2e'][i]} />
			))}
			<rect x={HEADWALL + 150} y={318} width={60} height={34} rx={6} fill="#7a1e1a" />
			<rect x={HEADWALL + 240} y={420} width={90} height={120} fill="#e8e4d6" />
			{range(5).map((i) => (
				<rect key={i} x={HEADWALL + 250} y={436 + i * 18} width={70 - (i % 2) * 20} height={4} fill="#7a766c" />
			))}
			{/* wall clock, 2:00 (the clock_* details draw over it when time matters) */}
			<g transform={`translate(${X(0.9)} 205)`}>
				<circle r={44} fill="#2d3133" />
				<circle r={38} fill="#ecebe4" />
				<rect x={-2.5} y={-20} width={5} height={22} rx={2} fill="#1d2022" transform="rotate(60)" />
				<rect x={-2} y={-30} width={4} height={32} rx={2} fill="#1d2022" />
				<rect x={-0.8} y={-32} width={1.6} height={36} fill="#c0392b" transform={`rotate(${(frame / 30) * 6})`} />
			</g>
			<Lino />
			<rect x={X(5.6)} y={720} width={150} height={140} rx={6} fill="#a4aca8" />
			<rect x={X(5.6) + 10} y={744} width={130} height={10} fill="#7d8581" />
			<circle cx={HEADWALL + 180} cy={335} r={rand(Math.floor(frame / 15)) > 0.5 ? 6 : 4} fill="#ff4b3a" />
		</g>
	),
	lit: () => (
		<g fill="#fff">
			{[-1, 1].map((s) => (
				<circle key={s} cx={FIRE + s * 90} cy={360} r={34} opacity={0.7} />
			))}
			<rect x={FIRE + 228} y={150} width={124} height={44} />
		</g>
	),
	glow: ({frame}) => (
		<g>
			<Halo id="w3lamp" x={HEADWALL + 40} y={300} r={240} color="#ffd9a8" a={0.3} />
			<Halo id="w3exit" x={FIRE + 290} y={172} r={170} color="#4fe08a" a={0.28} />
			{[-1, 1].map((s) => (
				<Halo key={s} id={`w3port${s}`} x={FIRE + s * 90} y={360} r={120} color="#cfe2ff" a={0.2 * flick(frame, s + 3)} />
			))}
			<circle cx={HEADWALL + 180} cy={335} r={4} fill="#ff6a50" opacity={rand(Math.floor(frame / 15)) > 0.5 ? 1 : 0.3} />
		</g>
	),
	fore: () => (
		<g>
			<path d={`M${L} -600 L${-30} -600 Q60 300 -10 1300 L${L} 1300 Z`} fill="#3f5a5c" opacity={0.95} />
			<path d="M-40 -600 Q50 300 -20 1300" fill="none" stroke="#2f4446" strokeWidth={18} />
		</g>
	),
	seat: Bed,
	light: (f) => ({
		ambient: '#1b2226',
		caster: [HEADWALL + 40, 320],
		lights: [
			{x: HEADWALL + 40, y: 330, rx: 1000, ry: 900, color: '#ffe2bc', power: 0.85},
			{x: FIRE, y: 380, rx: 520, ry: 640, color: '#bcd4f4', power: 0.55 * flick(f, 3)},
			{x: FIRE + 290, y: 170, rx: 300, ry: 260, color: '#7fe8a8', power: 0.45},
			{x: HEADWALL - 360, y: 300, rx: 380, ry: 420, color: '#6d86a8', power: 0.4},
		],
	}),
};

// ---------------------------------------------------------------- the porter's security office

const TUBE = X(3.6);
const Security: SetDef = {
	name: "Porters' lodge · Security",
	back: ({frame}) => (
		<g>
			<HospitalWall top="#7d857f" low="#5d6864" />
			{/* key cabinet: master keys */}
			<rect x={150} y={250} width={240} height={270} rx={6} fill="#5a5f62" />
			<rect x={164} y={264} width={212} height={242} fill="#3a3e40" />
			{range(18).map((i) => (
				<g key={i} transform={`translate(${186 + (i % 6) * 34} ${290 + Math.floor(i / 6) * 74})`}>
					<circle r={4} fill="#a8a8a0" />
					<path d="M0 4 v26 h8 M0 22 h6" stroke={i % 7 === 3 ? '#c43b2e' : '#cbb46a'} strokeWidth={4} fill="none" />
				</g>
			))}
			{/* CCTV wall */}
			<rect x={500} y={110} width={760} height={470} rx={6} fill="#141619" />
			{range(12).map((i) => {
				const x = 518 + (i % 4) * 184, y = 128 + Math.floor(i / 4) * 150;
				const dead = i === 9 && rand(Math.floor(frame / 3)) > 0.35;
				return (
					<g key={i}>
						<rect x={x} y={y} width={172} height={136} fill={dead ? '#8d939a' : i % 4 === 1 ? '#3c6a62' : '#35587a'} />
						{!dead && (
							<>
								<path d={`M${x} ${y + 136} L${x + 62} ${y + 54} L${x + 110} ${y + 54} L${x + 172} ${y + 136}`} fill="none" stroke="#a7c6dc" strokeWidth={2} opacity={0.6} />
								{i % 3 === 0 && <rect x={x + 80 + Math.sin(frame * 0.02 + i) * 14} y={y + 62} width={10} height={34} rx={5} fill="#16222c" />}
							</>
						)}
						{range(11).map((k) => (
							<rect key={k} x={x} y={y + k * 12.4} width={172} height={2} fill="#000" opacity={0.22} />
						))}
						<text x={x + 6} y={y + 14} fill="#e6f2f8" opacity={0.7} style={{font: '400 10px "PT Mono", monospace'}}>
							CAM {String(i + 1).padStart(2, '0')}
						</text>
					</g>
				);
			})}
			{/* pneumatic tube station */}
			<rect x={TUBE - 30} y={-600} width={60} height={760} fill="#b8c6cc" opacity={0.5} />
			<rect x={TUBE - 40} y={-600} width={10} height={760} fill="#d7e2e6" opacity={0.6} />
			<rect x={TUBE - 90} y={150} width={180} height={300} rx={10} fill="#a9b0b2" />
			<rect x={TUBE - 66} y={190} width={132} height={140} rx={8} fill="#5d6568" />
			<rect x={TUBE - 70} y={360} width={140} height={60} rx={6} fill="#7c8487" />
			{/* capsules arrive via the `capsule_arrive` detail */}
			<text x={TUBE} y={176} textAnchor="middle" fill="#2c3234" style={{font: '700 18px "DIN Condensed", sans-serif', letterSpacing: 2}}>
				PTS · STATION 4
			</text>
			<rect x={X(6)} y={220} width={240} height={FLOOR - 220} fill="#3e4a4e" />
			<rect x={X(6) + 20} y={240} width={200} height={FLOOR - 244} fill="#68787c" />
			<Lino />
			{/* desk: phone, radio, logbook, mug, keyboard */}
			<rect x={440} y={636} width={900} height={24} fill="#5b4532" />
			<rect x={460} y={660} width={860} height={FLOOR - 640} fill="#453428" />
			<rect x={700} y={612} width={240} height={24} rx={4} fill="#26282a" />
			<rect x={520} y={592} width={110} height={44} rx={6} fill="#2e3234" />
			<line x1={600} y1={592} x2={630} y2={520} stroke="#8a8c88" strokeWidth={3} />
			<rect x={990} y={606} width={150} height={30} fill="#d8cfb4" />
			<rect x={1170} y={590} width={40} height={46} rx={5} fill="#c9c6bc" />
			<path d="M1236 636 l18 -80 l46 -20" fill="none" stroke="#2b2d2e" strokeWidth={8} strokeLinecap="round" />
			<path d="M1284 524 l50 10 l-18 40 Z" fill="#2b2d2e" />
		</g>
	),
	lit: ({frame}) => (
		<g fill="#fff" opacity={0.85}>
			{range(12).map((i) => (
				<rect key={i} x={518 + (i % 4) * 184} y={128 + Math.floor(i / 4) * 150} width={172} height={136} opacity={i === 9 && rand(Math.floor(frame / 3)) > 0.35 ? 1 : 0.85} />
			))}
		</g>
	),
	glow: () => (
		<g>
			<Halo id="secmon" x={880} y={340} r={640} color="#86b0ff" a={0.13} />
			<Halo id="seclamp" x={1316} y={560} r={260} color="#ffd59a" a={0.35} />
		</g>
	),
	fore: () => <rect x={L} y={-600} width={760} height={2000} rx={30} fill="#1a1e20" transform="translate(-40 0)" />,
	light: () => ({
		ambient: '#1c2027',
		caster: [1316, 570],
		lights: [
			{x: 880, y: 360, rx: 1050, ry: 800, color: '#b4ccff', power: 0.9},
			{x: 1316, y: 600, rx: 640, ry: 520, color: '#ffe0b0', power: 0.85},
		],
	}),
};

// ---------------------------------------------------------------- ambulance bay, outside A&E

const DOORS = X(-2);
const AMBO = X(3.6);
const AmbulanceBay: SetDef = {
	name: "Ambulance bay · St. Aldric's",
	back: () => (
		<g>
			<linearGradient id="abSky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#0c111c" />
				<stop offset="1" stopColor="#27304a" />
			</linearGradient>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="url(#abSky)" />
			{/* hospital frontage, canopy, A&E doors */}
			<rect x={L} y={-100} width={X(1.4) - L} height={FLOOR + 100} fill="#5c6064" />
			{range(6).map((r) =>
				range(10).map((c) => <rect key={`${r}${c}`} x={L + 40 + c * 150} y={-60 + r * 70} width={90} height={40} fill="#3a3e44" />),
			)}
			<rect x={L} y={280} width={X(1.6) - L} height={40} fill="#3e4246" />
			<rect x={DOORS - 200} y={360} width={400} height={FLOOR - 360} fill="#cfdcd2" />
			<rect x={DOORS - 4} y={360} width={8} height={FLOOR - 360} fill="#5c6064" />
			<rect x={DOORS - 230} y={196} width={460} height={70} rx={6} fill="#b02620" />
			<text x={DOORS} y={246} textAnchor="middle" fill="#fff4f0" style={{font: '800 46px "Helvetica Neue", Arial', letterSpacing: 10}}>
				EMERGENCY
			</text>
			<rect x={L} y={FLOOR} width={R - L} height={900} fill="#2f3236" />
			{range(14).map((i) => (
				<rect key={i} x={L + i * 260} y={FLOOR + 40} width={120} height={8} fill="#d8c45a" opacity={0.7} />
			))}
		</g>
	),
	lit: () => <rect x={DOORS - 230} y={196} width={460} height={70} fill="#fff" />,
	glow: ({frame}) => {
		const on = Math.floor(frame / 6) % 2; // light bar: lights, no siren
		return (
			<g>
				<Halo id="abBlue" x={AMBO - 60} y={FLOOR - 360} r={520} color="#3f7bff" a={on ? 0.35 : 0.05} />
				<Halo id="abRed" x={AMBO + 60} y={FLOOR - 360} r={520} color="#ff3a30" a={on ? 0.05 : 0.3} />
				<Halo id="abSign" x={DOORS} y={230} r={300} color="#ff4a3a" a={0.18} />
			</g>
		);
	},
	fore: () => (
		<g>
			<rect x={40} y={560} width={70} height={700} rx={30} fill="#d8b22a" />
			{[620, 720, 820].map((y) => (
				<rect key={y} x={40} y={y} width={70} height={40} fill="#1b1b1b" />
			))}
		</g>
	),
	light: (f) => {
		const on = Math.floor(f / 6) % 2;
		return {
			ambient: '#262b38',
			caster: [DOORS, 560],
			lights: [
				{x: DOORS, y: 600, rx: 900, ry: 620, color: '#e6f2e6', power: 0.85},
				{x: AMBO - 60, y: FLOOR - 360, rx: 900, ry: 800, color: '#6f9bff', power: on ? 0.65 : 0.1},
				{x: AMBO + 60, y: FLOOR - 360, rx: 900, ry: 800, color: '#ff6a5a', power: on ? 0.1 : 0.55},
			],
		};
	},
};

// ---------------------------------------------------------------- sluice room: water for 40 days

const Sluice: SetDef = {
	name: 'Sluice room · Ward 3',
	back: () => (
		<g>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="#c6ccc8" />
			{range(60).map((i) => (
				<rect key={i} x={L + i * 60} y={-600} width={2} height={FLOOR + 600} fill="#a9b0ac" />
			))}
			{range(26).map((i) => (
				<rect key={`h${i}`} x={L} y={-600 + i * 56} width={R - L} height={2} fill="#a9b0ac" />
			))}
			{/* steel sinks, taps, bleach shelf */}
			<rect x={160} y={600} width={560} height={30} fill="#c2c8ca" />
			<rect x={180} y={630} width={520} height={FLOOR - 630} fill="#9fa6a8" />
			{[300, 560].map((x) => (
				<path key={x} d={`M${x} 600 v-70 q0 -16 18 -16 h30 v14`} fill="none" stroke="#7d8486" strokeWidth={8} strokeLinecap="round" />
			))}
			<rect x={190} y={300} width={500} height={14} fill="#8a9092" />
			{range(7).map((i) => (
				<g key={i} transform={`translate(${210 + i * 66} 300)`}>
					<path d="M0 0 v-66 q0 -10 10 -14 l6 -14 h16 l6 14 q10 4 10 14 v66 Z" fill="#eef0ec" />
					<rect x={14} y={-108} width={20} height={14} rx={3} fill="#2f63b0" />
					<rect x={4} y={-52} width={40} height={20} fill="#2f63b0" opacity={0.8} />
				</g>
			))}
			{/* the big tub (its water is the `tub_fill` detail) */}
			<rect x={760} y={690} width={440} height={FLOOR - 690} rx={20} fill="#d6dbdc" />
			<rect x={776} y={706} width={408} height={FLOOR - 720} rx={10} fill="#b9c0c2" />
			<text x={980} y={160} textAnchor="middle" fill="#3c4442" style={{font: '700 30px "DIN Condensed", sans-serif', letterSpacing: 6}}>
				SLUICE · CLEAN HANDS ONLY
			</text>
			<Lino />
			{/* the forty jugs are the `jugs` detail */}
		</g>
	),
	glow: ({frame}) => <Panel x={980} id="slPanel" on={rand(Math.floor(frame / 5)) > 0.06 ? 1 : 0.4} />,
	fore: () => (
		<g>
			<rect x={1840} y={420} width={300} height={40} fill="#8f989a" />
			<rect x={1860} y={460} width={16} height={900} fill="#6f777a" />
		</g>
	),
	light: () => ({
		ambient: '#2a3133',
		caster: [980, 40],
		lights: [{x: 980, y: 120, rx: 1300, ry: 1200, color: '#eef4ff', power: 0.95}],
	}),
};

// ---------------------------------------------------------------- east wing corridor

const ROOMS = range(7).map((i) => L + 300 + i * 520);
const Corridor: SetDef = {
	name: 'East wing · corridor',
	back: ({frame}) => (
		<g>
			<HospitalWall top="#869189" low="#677570" />
			{ROOMS.map((x, i) => {
				const ringing = false; // E16's bell is the `call_light` detail
				return (
					<g key={x}>
						<rect x={x - 6} y={290} width={232} height={FLOOR - 290} fill="#4c585a" />
						<rect x={x} y={300} width={220} height={FLOOR - 300} fill="#7a96a0" />
						<rect x={x + 150} y={340} width={46} height={150} fill="#2b3a42" />
						<rect x={x + 18} y={600} width={18} height={60} rx={6} fill="#c8ccc8" />
						<rect x={x + 70} y={250} width={80} height={30} rx={4} fill="#e8e4d8" />
						<text x={x + 110} y={272} textAnchor="middle" fill="#3a3e3c" style={{font: '700 20px "DIN Condensed", sans-serif'}}>
							E{12 + i}
						</text>
						<path d={`M${x + 90} 236 a20 20 0 0 1 40 0 Z`} fill={ringing ? '#ff4a3a' : '#6a2420'} />
					</g>
				);
			})}
			<rect x={L} y={630} width={R - L} height={14} rx={7} fill="#8a6a48" />
			<g transform="translate(830 100)">
				<rect width={260} height={52} rx={6} fill="#1f6e4c" />
				<text x={130} y={37} textAnchor="middle" fill="#effff6" style={{font: '700 30px "DIN Condensed", sans-serif', letterSpacing: 4}}>
					EAST WING →
				</text>
			</g>
			<Lino />
			{/* the lights' reflections in the polished floor */}
			{[300, 960, 1620].map((x) => (
				<ellipse key={x} cx={x} cy={FLOOR + 60} rx={180} ry={10} fill="#9fb0bc" opacity={0.25} />
			))}
		</g>
	),
	lit: () => (
		<g fill="#fff" opacity={0.6}>
			{ROOMS.map((x) => (
				<rect key={x} x={x + 150} y={340} width={46} height={150} />
			))}
		</g>
	),
	glow: ({frame}) => (
		<g>
			{[300, 960, 1620].map((x, i) => (
				<Panel key={x} x={x} id={`cor${i}`} on={i === 2 ? (rand(Math.floor(frame / 4)) > 0.3 ? 1 : 0.15) : 1} />
			))}
		</g>
	),
	fore: () => (
		<g>
			<rect x={-160} y={-600} width={200} height={2000} fill="#2a3132" />
			<rect x={1880} y={-600} width={220} height={2000} fill="#2a3132" />
		</g>
	),
	light: (f) => ({
		ambient: '#1e2428',
		caster: [960, 40],
		lights: [300, 960, 1620].map((x, i) => ({x, y: 200, rx: 700, ry: 1000, color: '#e2ecff', power: i === 2 ? (rand(Math.floor(f / 4)) > 0.3 ? 0.8 : 0.15) : 0.8})),
	}),
};

// ---------------------------------------------------------------- B1: pathology, morgue, the valve

const MORGUE = X(-1);
const COLD = X(1.6);
const VALVE = X(4.4);
const Basement: SetDef = {
	name: 'B1 · Pathology & Mortuary',
	back: () => (
		<g>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="#55595b" />
			{[[200, 300, 260, 140], [1400, 200, 300, 200], [700, 700, 200, 120]].map(([x, y, rx, ry], i) => (
				<ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#45494b" opacity={0.6} />
			))}
			{/* pipes along the ceiling, one dropping to the valve */}
			{[70, 110, 150].map((y, i) => (
				<rect key={y} x={L} y={y} width={R - L} height={[26, 18, 30][i]} rx={9} fill={['#6e5a44', '#7d8486', '#8a3a30'][i]} />
			))}
			<rect x={VALVE - 16} y={150} width={32} height={420} fill="#8a3a30" />
			<g transform={`translate(${VALVE} 540)`}>
				<circle r={74} fill="none" stroke="#b0302a" strokeWidth={16} />
				<path d="M-74 0 H74 M0 -74 V74" stroke="#b0302a" strokeWidth={12} />
				<circle r={16} fill="#4a1a16" />
			</g>
			{/* service stairs, left */}
			<path d={`M${L} ${FLOOR} L${X(-4.4)} ${FLOOR} L${X(-6.6)} 200 L${L} 200 Z`} fill="#3c4042" />
			{range(9).map((i) => (
				<rect key={i} x={X(-4.4) - i * 32 - 40} y={FLOOR - i * 74 - 12} width={60} height={12} fill="#5f6466" />
			))}
			<path d={`M${X(-4.2)} ${FLOOR - 90} L${X(-6.6)} 150`} stroke="#c8a83a" strokeWidth={8} />
			<rect x={X(-4.2) - 4} y={FLOOR - 90} width={8} height={90} fill="#c8a83a" />
			{/* mortuary doors, chained and bulging */}
			<rect x={MORGUE - 220} y={240} width={440} height={FLOOR - 240} fill="#2e3234" />
			{[-1, 1].map((s) => (
				<path key={s} d={`M${MORGUE} 256 L${MORGUE + s * 204} 256 L${MORGUE + s * 204} ${FLOOR - 4} L${MORGUE} ${FLOOR - 4} Q${MORGUE + s * 26} 560 ${MORGUE} 256 Z`} fill="#a8b0b2" />
			))}
			{/* the chain across these doors is the `morgue_chain` detail */}
			<rect x={MORGUE - 200} y={176} width={400} height={44} fill="#e8e4d8" />
			<text x={MORGUE} y={207} textAnchor="middle" fill="#8a1e18" style={{font: '700 24px "DIN Condensed", sans-serif', letterSpacing: 3}}>
				MORTUARY · AUTHORISED STAFF ONLY
			</text>
			{/* cold room window, frosted */}
			<rect x={COLD - 170} y={290} width={340} height={280} fill="#3e4446" />
			<rect x={COLD - 156} y={304} width={312} height={252} fill="#b9d6e6" />
			{range(30).map((i) => (
				<circle key={i} cx={COLD - 150 + rand(i) * 300} cy={310 + rand(i + 40) * 240} r={6 + rand(i + 7) * 26} fill="#eef6fb" opacity={0.45} />
			))}
			<text x={COLD} y={270} textAnchor="middle" fill="#cfd6d8" style={{font: '700 22px "DIN Condensed", sans-serif', letterSpacing: 4}}>
				PATHOLOGY · COLD ROOM 2
			</text>
			<rect x={L} y={FLOOR} width={R - L} height={900} fill="#3a3d3f" />
			{range(10).map((i) => (
				<ellipse key={i} cx={L + rand(i) * (R - L)} cy={FLOOR + 30 + rand(i + 3) * 200} rx={60 + rand(i + 5) * 80} ry={10} fill="#2f3234" />
			))}
		</g>
	),
	lit: () => <rect x={COLD - 156} y={304} width={312} height={252} fill="#fff" opacity={0.8} />,
	glow: ({frame}) => {
		const spin = Math.abs(Math.sin(frame * 0.12));
		return (
			<g>
				<path d={`M${MORGUE - 30} 150 a30 30 0 0 1 60 0 Z`} fill="#ff3a2a" />
				<Halo id="b1red" x={MORGUE} y={150} r={420} color="#ff3a2a" a={0.12 + 0.25 * spin} />
				<Halo id="b1cold" x={COLD} y={430} r={300} color="#bfe2ff" a={0.25} />
			</g>
		);
	},
	fore: () => (
		<g>
			<rect x={1860} y={-600} width={56} height={2000} fill="#4a3a2e" />
			<rect x={1840} y={300} width={96} height={30} rx={8} fill="#2e2620" />
		</g>
	),
	light: (f) => ({
		ambient: '#181a1d',
		caster: [COLD, 430],
		lights: [
			{x: MORGUE, y: 200, rx: 900, ry: 900, color: '#ff5a48', power: 0.25 + 0.45 * Math.abs(Math.sin(f * 0.12))},
			{x: COLD, y: 450, rx: 820, ry: 700, color: '#c4e2ff', power: 0.8},
		],
	}),
};

// ---------------------------------------------------------------- the roof: helipad, 2:30 a.m.

const HELI = X(3.8);
const Roof: SetDef = {
	name: "Roof · St. Aldric's helipad",
	back: ({frame}) => (
		<g>
			<linearGradient id="rfSky" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0" stopColor="#080c16" />
				<stop offset="0.75" stopColor="#1e2840" />
				<stop offset="1" stopColor="#3a3448" />
			</linearGradient>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="url(#rfSky)" />
			<circle cx={420} cy={120} r={44} fill="#e8e4d0" />
			{range(18).map((i) => {
				const w = 160 + rand(i) * 140, h = 120 + rand(i + 4) * 260;
				return <rect key={i} x={L + i * 190} y={760 - h} width={w} height={h + 40} fill="#141a26" />;
			})}
			{range(80).map((i) => (
				<rect key={i} x={L + rand(i * 3) * (R - L)} y={520 + rand(i + 2) * 260} width={10} height={14} fill="#ffd98a" opacity={rand(i) > 0.7 ? 0 : 0.8} />
			))}
			{/* stair hut, railing */}
			<rect x={-60} y={420} width={360} height={FLOOR - 420} fill="#4a4e54" />
			<rect x={120} y={560} width={120} height={FLOOR - 560} fill="#e8d9a8" />
			<rect x={L} y={760} width={R - L} height={10} fill="#8a8e92" />
			{range(40).map((i) => (
				<rect key={i} x={L + i * 90} y={760} width={8} height={FLOOR - 760} fill="#8a8e92" />
			))}
			<rect x={L} y={FLOOR} width={R - L} height={900} fill="#3a3e44" />
			<ellipse cx={HELI - 300} cy={FLOOR + 70} rx={700} ry={50} fill="none" stroke="#d8c45a" strokeWidth={8} />
			{/* the helicopter */}
			<g transform={`translate(${HELI} ${FLOOR + 10})`}>
				<path d="M-300 -60 Q-330 -200 -200 -230 L60 -230 Q140 -220 160 -150 L170 -70 Z" fill="#26304a" />
				<path d="M150 -170 L560 -200 L560 -170 L170 -120 Z" fill="#26304a" />
				<path d="M540 -260 L580 -260 L570 -170 L540 -170 Z" fill="#26304a" />
				<path d="M-280 -190 Q-270 -215 -200 -218 L-140 -218 L-140 -130 L-290 -130 Z" fill="#9fbad8" />
				<rect x={-40} y={-210} width={90} height={70} rx={8} fill="#9fbad8" opacity={0.6} />
				<path d="M-260 -10 H140 M-200 -60 L-220 -10 M80 -60 L100 -10" stroke="#9aa0a8" strokeWidth={10} strokeLinecap="round" />
				<rect x={-60} y={-262} width={60} height={34} fill="#1c2236" />
			</g>
			{/* main rotor: a spinning blur */}
			<ellipse cx={HELI - 30} cy={FLOOR - 258} rx={520} ry={14} fill="#8a96aa" opacity={0.25} />
			{[0, 1].map((k) => {
				const w = 1040 * Math.abs(Math.cos(frame * 0.9 + k * 1.57));
				return <rect key={k} x={HELI - 30 - w / 2} y={FLOOR - 262} width={w} height={8} fill="#aab4c6" opacity={0.6} />;
			})}
		</g>
	),
	lit: () => (
		<g fill="#fff">
			<circle cx={420} cy={120} r={44} />
			<rect x={120} y={560} width={120} height={FLOOR - 560} opacity={0.8} />
		</g>
	),
	glow: ({frame}) => {
		return (
			<g>
				<circle cx={HELI + 560} cy={FLOOR - 250} r={7} fill="#ff3a2a" opacity={Math.floor(frame / 12) % 2 ? 1 : 0.15} />
				<Halo id="rfBeacon" x={HELI + 560} y={FLOOR - 250} r={160} color="#ff3a2a" a={Math.floor(frame / 12) % 2 ? 0.4 : 0} />
				<Halo id="rfSpot" x={HELI - 120} y={FLOOR - 40} r={420} color="#e8f0ff" a={0.12} />
			</g>
		);
	},
	seat: JumpSeat,
	fore: () => (
		<g>
			<rect x={30} y={640} width={50} height={700} fill="#5a5e64" />
			<rect x={L} y={640} width={600} height={22} fill="#5a5e64" />
		</g>
	),
	light: () => ({
		ambient: '#2a3246',
		caster: [HELI - 120, 600],
		lights: [
			{x: HELI - 120, y: 640, rx: 1000, ry: 600, color: '#e4ecff', power: 0.7},
			{x: 180, y: 700, rx: 420, ry: 400, color: '#ffe8b8', power: 0.6},
			{x: 420, y: 120, rx: 900, ry: 700, color: '#9fb2d4', power: 0.4},
		],
	}),
};

// ---------------------------------------------------------------- 24h corner shop, the $900 run

const GOODS = ['#e8e2d0', '#d8b46a', '#c9573f', '#8a6a3a', '#e8e2d0', '#6a8a4a'];
const Shop: SetDef = {
	name: '24h corner shop · Mill Road',
	back: () => (
		<g>
			<rect x={L} y={-600} width={R - L} height={FLOOR + 600} fill="#9a958a" />
			{[260, 430, 600, 770].map((y, r) => (
				<g key={y}>
					{range(80).map((i) => {
						const run = Math.floor(i / 5);
						const sack = r === 3;
						const h = sack ? 120 : 70 + rand(r * 7 + run) * 50;
						return sack ? (
							<path key={i} d={`M${L + 20 + i * 44} ${y} q-4 -${h * 0.6} 8 -${h} h26 q12 ${h * 0.4} 8 ${h} Z`} fill="#ece6d4" />
						) : (
							<rect key={i} x={L + 12 + i * 42} y={y - h} width={36} height={h} rx={r === 1 ? 14 : 3} fill={GOODS[Math.floor(rand(r * 13 + run) * GOODS.length)]} />
						);
					})}
					<rect x={L} y={y} width={R - L} height={16} fill="#6e665a" />
				</g>
			))}
			<g transform="translate(1180 690)">
				<rect width={170} height={70} fill="#c84a32" />
				<text x={85} y={46} textAnchor="middle" fill="#fff" style={{font: '800 30px "Helvetica Neue", Arial'}}>
					RICE 10kg
				</text>
			</g>
			<TileFloor a="#8e887c" b="#a09a8e" line="#7a746a" />
		</g>
	),
	glow: () => (
		<g>
			{[300, 960, 1620].map((x, i) => (
				<Panel key={x} x={x} id={`shop${i}`} />
			))}
		</g>
	),
	light: () => ({
		ambient: '#3a3834',
		caster: [960, 40],
		lights: [300, 960, 1620].map((x) => ({x, y: 200, rx: 760, ry: 1100, color: '#f2f4ff', power: 0.85})),
	}),
};

export const SETS: Record<string, SetDef> = {
	security_office: Security,
	ambulance_bay: AmbulanceBay,
	ward_3: Ward3,
	sluice_room: Sluice,
	east_corridor: Corridor,
	basement_b1: Basement,
	roof: Roof,
	corner_shop: Shop,
};

