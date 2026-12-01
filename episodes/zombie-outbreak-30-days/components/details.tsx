// St. Aldric's: this episode's story objects. Everything the narration names that the viewer should SEE
// (the bike locks, the bracket and its three screws, eight drops of bleach, the capsule in the tube) is drawn
// here and animated by cues: every beat with `prop: <id>` starts that object's next step (see DetailDef in the kit).
// Origin = the ground at the prop's x (y up is negative); held items: the hand. Layout notes: episode.json `details`.
import React from 'react';
import {GROUND, Person, SEAT, prog, rand, range, sample, step, type DetailDef, type DetailProps} from '../../../renderer/src/theme/kit';

const W = (y: number) => y - GROUND; // a world y (as the sets draw it) in prop-local space
const clamp = (v: number, a = 0, b = 1) => Math.min(Math.max(v, a), b);
const STEEL = '#8e979a';
const DARK = '#22262a';
const SLEEVE = '#d9d9d4'; // "you": the white hoodie, for hands that come into an insert shot
const SKIN = '#e7ae85';
const MONO = '"PT Mono", "Andale Mono", Menlo, monospace';
const DIN = '"DIN Condensed", "Helvetica Neue", Arial, sans-serif';

/** A motion-graphics tag that types itself on: the label the narrator just said ("3-INCH SCREWS"). */
const Tag: React.FC<{x: number; y: number; t: number; text: string; size?: number; anchor?: 'start' | 'middle' | 'end'; color?: string}> = ({x, y, t, text, size = 22, anchor = 'start', color = '#f1eee6'}) => {
	if (t < 0) return null;
	const shown = text.slice(0, Math.floor(t * 1.6) + 1);
	const w = text.length * size * 0.62 + 20;
	const x0 = anchor === 'middle' ? x - w / 2 : anchor === 'end' ? x - w : x;
	return (
		<g opacity={clamp(t / 4)}>
			<rect x={x0} y={y - size - 6} width={w} height={size + 16} fill="#0c0e10" opacity={0.72} />
			<rect x={x0} y={y - size - 6} width={4} height={size + 16} fill="#d0392b" />
			<text x={x0 + 12} y={y + 2} fill={color} style={{font: `400 ${size}px ${MONO}`, letterSpacing: 2}}>
				{shown}
			</text>
		</g>
	);
};

/** Expanding rings where something is struck: knocks, taps, a thud. */
const Rings: React.FC<{x: number; y: number; t: number; r?: number; color?: string}> = ({x, y, t, r = 46, color = '#f4efe6'}) =>
	t < 0 || t > 16 ? null : (
		<g fill="none" stroke={color}>
			{[0, 5].map((d) => {
				const u = (t - d) / 12;
				return u > 0 && u < 1 ? <circle key={d} cx={x} cy={y} r={8 + u * r} strokeWidth={5 * (1 - u)} opacity={0.85 * (1 - u)} /> : null;
			})}
		</g>
	);

/** A white-sleeved forearm and hand coming into an insert from the edge of frame, ending at (x, y). */
const Arm: React.FC<{x: number; y: number; from: [number, number]}> = ({x, y, from}) => (
	<g>
		<line x1={from[0]} y1={from[1]} x2={x} y2={y} stroke={SLEEVE} strokeWidth={30} strokeLinecap="round" />
		<line x1={x + (from[0] - x) * 0.12} y1={y + (from[1] - y) * 0.12} x2={x + (from[0] - x) * 0.2} y2={y + (from[1] - y) * 0.2} stroke="#b9b9b2" strokeWidth={32} />
		<circle cx={x} cy={y} r={15} fill={SKIN} />
	</g>
);

// ================================================================ Ward 3: the fire doors (prop x = -4.2, the doors' centre)
// The doors: leaves ±190 wide, handles at y -375..-357 (x ±24..150), portholes at x ±90, y -535, maglock at the head.

const HANDLE_Y = W(529);
const BAR_Y = W(653);

/** The magnetic lock on the head of the doors. Cue 1: the power drops: the LED dies, the armature falls away. */
const Maglock: React.FC<DetailProps> = ({steps}) => {
	const off = step(steps, 0);
	const drop = off < 0 ? 0 : clamp(off / 6) * 14;
	const led = off < 0 ? 1 : off < 12 ? (Math.floor(off / 2) % 2 ? 0.2 : 1) : 0;
	return (
		<g>
			<rect x={-110} y={W(210) + drop} width={220} height={16} rx={3} fill={STEEL} />
			<rect x={-60} y={W(186)} width={120} height={18} rx={3} fill="#3a3f42" />
			<circle cx={74} cy={W(195)} r={7} fill={led > 0.5 ? '#ff4a3a' : '#4a2a28'} opacity={0.5 + led / 2} />
			{led > 0.5 && <circle cx={74} cy={W(195)} r={16} fill="#ff4a3a" opacity={0.25} />}
			<text x={-50} y={W(200)} fill="#d8dcdc" style={{font: `700 13px ${DIN}`, letterSpacing: 2}}>
				{off < 0 ? 'MAG · LOCKED' : 'MAG · NO POWER'}
			</text>
			{off >= 0 && off < 30 && <Tag x={-10} y={W(150)} t={off - 4} text="POWER OFF = DOORS OPEN" size={18} anchor="middle" />}
			{off >= 0 && off < 8 && <circle cx={0} cy={W(212)} r={20 * (1 - off / 8)} fill="#bfe3ff" opacity={0.7 * (1 - off / 8)} />}
		</g>
	);
};

/** Heavy chain links from a to b, sagging by `sag`. `grow` 0..1 draws it on. */
const Chain: React.FC<{a: [number, number]; b: [number, number]; sag: number; grow?: number; color?: string}> = ({a, b, sag, grow = 1, color = '#a6a69c'}) => {
	const n = 14;
	return (
		<g>
			{range(Math.round(n * grow)).map((i) => {
				const u = i / (n - 1);
				const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u + sag * 4 * u * (1 - u);
				return <ellipse key={i} cx={x} cy={y} rx={i % 2 ? 9 : 4} ry={i % 2 ? 5 : 8} fill="none" stroke={color} strokeWidth={4} />;
			})}
		</g>
	);
};

/** A heavy-duty bike U-lock: yellow body, steel shackle. `open` lifts the shackle out. */
const ULock: React.FC<{x: number; y: number; open?: number; s?: number}> = ({x, y, open = 0, s = 1}) => (
	<g transform={`translate(${x} ${y}) scale(${s})`}>
		<path d={`M-20 ${-6 - open * 26} v-44 a20 20 0 0 1 40 0 v44`} fill="none" stroke="#c4c8c8" strokeWidth={8} strokeLinecap="round" />
		<rect x={-30} y={-8} width={60} height={22} rx={6} fill="#e2b93a" />
		<rect x={-30} y={6} width={60} height={8} rx={3} fill="#a8862a" />
		<circle cx={18} cy={3} r={4} fill="#3a3220" />
	</g>
);

/** Two bike locks and a chain through the door handles. Cues: the chain goes through, lock one clicks, lock two clicks. */
const DoorChain: React.FC<DetailProps> = ({steps}) => {
	const cued = steps.length > 0;
	const chain = cued ? prog(steps, 0, 22) : 1;
	// one cue fits everything (chain, then lock, lock); three cues time each
	const l1 = !cued ? 99 : steps.length > 1 ? step(steps, 1) : step(steps, 0) - 14;
	const l2 = !cued ? 99 : steps.length > 2 ? step(steps, 2) : steps.length > 1 ? l1 - 10 : step(steps, 0) - 24;
	if (cued && step(steps, 0) < 0) return null;
	const lock = (t: number, x: number, y: number) => (t < 0 ? null : <ULock x={x} y={y - (1 - clamp(t / 5)) * 30} />);
	return (
		<g>
			<Chain a={[-60, HANDLE_Y + 6]} b={[60, HANDLE_Y + 6]} sag={40} grow={chain} />
			<Chain a={[-46, HANDLE_Y + 14]} b={[46, HANDLE_Y + 14]} sag={60} grow={chain} color="#8e8e86" />
			{lock(l1, -14, HANDLE_Y + 70)}
			{lock(l2, 22, HANDLE_Y + 92)}
			{l1 >= 0 && l1 < 10 && <Rings x={-14} y={HANDLE_Y + 70} t={l1} r={30} />}
			{l2 >= 0 && l2 < 10 && <Rings x={22} y={HANDLE_Y + 92} t={l2} r={30} />}
			{cued && l2 >= 0 && <Tag x={0} y={HANDLE_Y - 70} t={l2 - 6} text="2 BIKE LOCKS" size={18} anchor="middle" />}
		</g>
	);
};

/** The chain coming off (day 30): the shackles pop, the chain slides out of the handles and drops. */
const DoorUnchain: React.FC<DetailProps> = ({steps}) => {
	const t = step(steps, 0);
	const open = clamp(t / 8);
	const fall = clamp((t - 10) / 14);
	if (t > 30) return <Chain a={[-70, -6]} b={[50, -2]} sag={6} color="#8e8e86" />;
	return (
		<g transform={`translate(${fall * 20} ${fall * (-HANDLE_Y - 30)})`} opacity={1 - fall * 0.2}>
			<Chain a={[-60, HANDLE_Y + 6]} b={[60, HANDLE_Y + 6]} sag={40 + fall * 20} />
			<Chain a={[-46, HANDLE_Y + 14]} b={[46, HANDLE_Y + 14]} sag={60} color="#8e8e86" />
			<ULock x={-14} y={HANDLE_Y + 70} open={open} />
			<ULock x={22} y={HANDLE_Y + 92} open={open} />
		</g>
	);
};

/** A steel bar-bracket on the door frame with three 3-inch screws (`n` driven, the next one `turning` 0..1). */
const Bracket: React.FC<{x: number; n: number; turning?: number}> = ({x, n, turning = 0}) => (
	<g transform={`translate(${x} ${BAR_Y})`}>
		<path d="M-26 -52 h52 v104 h-52 Z" fill="#6f7679" />
		<path d="M-30 -18 h60 v36 h-60 Z" fill="#596064" />
		<path d="M-30 -18 v-10 h-10 v56 h10 v-10" fill="none" stroke="#596064" strokeWidth={6} />
		{[-38, 0, 38].map((dy, i) => {
			const done = i < n;
			const spin = i === n ? turning : done ? 1 : 0;
			const stand = done ? 0 : i === n ? 1 - turning : 1; // a screw stands proud until it is driven home
			return (
				<g key={i} transform={`translate(${dy === 0 ? 18 : 0} ${dy})`}>
					{stand > 0 && <rect x={-3} y={-3} width={4 + 26 * stand} height={6} fill="#b8bcbc" opacity={i <= n ? 1 : 0} />}
					<circle r={8} fill={i <= n || done ? '#c9ccc8' : 'none'} />
					{(i <= n || done) && <path d="M-6 0 H6 M0 -6 V6" stroke="#4a4e50" strokeWidth={2.5} transform={`rotate(${spin * 1440})`} />}
				</g>
			);
		})}
	</g>
);

/** The bar brackets. Cues: the right bracket goes up on the frame, then three screws are driven, one per cue. */
const DoorBrackets: React.FC<DetailProps> = ({steps, frame}) => {
	if (!steps.length) return (
		<g>
			<Bracket x={-206} n={3} />
			<Bracket x={206} n={3} />
		</g>
	);
	const up = step(steps, 0);
	if (up < 0) return null;
	const screws = [1, 2, 3].map((i) => step(steps, i));
	const DRIVE = 16;
	const n = screws.filter((s) => s >= DRIVE).length;
	const cur = screws.findIndex((s) => s >= 0 && s < DRIVE);
	const turning = cur >= 0 ? clamp(screws[cur] / DRIVE) : 0;
	// the drill: on the screw being driven, else hovering by the next one, gone after the third
	const last = screws[2];
	const target = cur >= 0 ? cur : Math.min(n, 2);
	const ty = BAR_Y + [-38, 0, 38][target];
	const tx = 206 + (target === 1 ? 18 : 0) + 30;
	const away = last >= DRIVE ? clamp((last - DRIVE) / 10) : 0;
	const whirr = cur >= 0;
	const slide = clamp(up / 10);
	return (
		<g>
			<Bracket x={-206} n={3} />
			<g transform={`translate(${(1 - slide) * 60} 0)`} opacity={slide}>
				<Bracket x={206} n={n} turning={turning} />
			</g>
			{screws[0] < 0 && up >= 0 && <Arm x={232} y={BAR_Y} from={[420, BAR_Y + 160]} />}
			{screws[0] >= 0 && away < 1 && (
				<g transform={`translate(${tx + away * 140 + (whirr ? Math.sin(frame * 2.3) * 1.5 : 0)} ${ty + away * 80})`} opacity={1 - away}>
					{/* cordless drill, bit on the screw */}
					<rect x={0} y={-5} width={34} height={10} fill="#9aa0a2" />
					<path d="M30 -26 h96 q12 0 12 12 v24 q0 12 -12 12 h-96 Z" fill="#d06a24" />
					<path d="M92 10 l-10 70 h40 l6 -70 Z" fill="#2c2f31" />
					<rect x={76} y={78} width={58} height={34} rx={6} fill="#2c2f31" />
					<circle cx={128} cy={-2} r={5} fill="#f2c44a" />
					{whirr && <path d="M36 -16 a14 14 0 0 1 0 32 M44 -22 a20 20 0 0 1 0 44" fill="none" stroke="#f4efe6" strokeWidth={3} opacity={0.7} />}
					<Arm x={110} y={30} from={[300, 160]} />
				</g>
			)}
			{screws[0] >= 0 && <Tag x={250} y={BAR_Y - 80} t={screws[0]} text={`3-INCH SCREWS  ${Math.min(n + (cur >= 0 ? 1 : 0), 3)}/3`} size={14} />}
		</g>
	);
};

/** The steel bar across both doors, sitting in the brackets. Cue: it drops in. */
const DoorBar: React.FC<DetailProps> = ({steps}) => {
	const t = steps.length ? step(steps, 0) : 99;
	if (t < 0) return null;
	const y = t < 7 ? -90 * (1 - (t / 7) ** 2) : t < 11 ? -6 * Math.sin(((t - 7) / 4) * Math.PI) : 0;
	return (
		<g transform={`translate(0 ${y})`}>
			<rect x={-236} y={BAR_Y - 12} width={472} height={24} rx={4} fill="#3a3f42" />
			<rect x={-236} y={BAR_Y - 12} width={472} height={6} rx={3} fill="#6a7174" />
			{t < 14 && t >= 7 && <Rings x={206} y={BAR_Y} t={t - 7} r={40} />}
		</g>
	);
};

/** The bar lifted out and carried off (day 30). */
const DoorBarOff: React.FC<DetailProps> = ({steps}) => {
	const t = step(steps, 0);
	const u = clamp(t / 18);
	if (u >= 1) return null;
	return (
		<g transform={`translate(${u * 260} ${-u * 60})`} opacity={1 - u}>
			<rect x={-236} y={BAR_Y - 12} width={472} height={24} rx={4} fill="#3a3f42" />
		</g>
	);
};

/** The fire doors open onto the dim corridor and the lift. `shut` 0..1 swings the leaves closed. */
const Doorway: React.FC<{shut: number}> = ({shut}) => {
	const leaf = 18 + shut * 168;
	return (
		<g>
			<rect x={-186} y={W(196)} width={372} height={W(860) - W(196)} fill="#1c2226" />
			{/* the corridor beyond: far wall, floor, the lift with its lit call panel */}
			<rect x={-186} y={W(560)} width={372} height={W(860) - W(560)} fill="#2a3134" />
			<path d={`M-186 ${W(860)} L-60 ${W(700)} L60 ${W(700)} L186 ${W(860)} Z`} fill="#3a4246" />
			<rect x={-44} y={W(420)} width={88} height={W(700) - W(420)} fill="#7d878a" />
			<rect x={-2} y={W(420)} width={4} height={W(700) - W(420)} fill="#4a5255" />
			<rect x={52} y={W(520)} width={14} height={22} rx={3} fill="#ffcf6a" />
			<rect x={-44} y={W(400)} width={88} height={14} fill="#1a1f22" />
			<text x={0} y={W(411)} textAnchor="middle" fill="#ffb84a" style={{font: `700 12px ${DIN}`}}>
				LIFT · G
			</text>
			{/* the leaves */}
			<rect x={-190} y={W(196)} width={leaf} height={W(860) - W(196)} fill="#6f8a94" />
			<rect x={190 - leaf} y={W(196)} width={leaf} height={W(860) - W(196)} fill="#6f8a94" />
			<rect x={-190 + leaf - 6} y={W(196)} width={6} height={W(860) - W(196)} fill="#4a5c62" />
			<rect x={190 - leaf} y={W(196)} width={6} height={W(860) - W(196)} fill="#4a5c62" />
		</g>
	);
};
/** The fire doors standing open on the corridor and the lift (x -4.2). Cue: they swing shut. */
const DoorOpen: React.FC<DetailProps> = ({steps}) => <Doorway shut={steps.length ? clamp(step(steps, 0) / 12) ** 2 : 0} />;
/** The fire doors, closed. Cue: they swing open onto the corridor. */
const DoorOpening: React.FC<DetailProps> = ({steps}) => (step(steps, 0) < 0 ? null : <Doorway shut={1 - prog(steps, 0, 20)} />);

/** Knocks on the doors: each cue is one soft knock (rings on the leaf, the porthole light shivers). */
const DoorKnock: React.FC<DetailProps> = ({steps}) => {
	const n = steps.filter((t) => t >= 0).length;
	return (
		<g>
			{steps.map((t, i) => (
				<g key={i}>
					<Rings x={-70} y={W(470)} t={t} r={50} />
					{t >= 0 && t < 6 && <rect x={-190} y={W(196)} width={4} height={W(860) - W(196)} fill="#c9dde4" opacity={0.6 * (1 - t / 6)} />}
				</g>
			))}
			{n > 0 && <Tag x={-200} y={W(300)} t={40} text={`KNOCK${' ·'.repeat(((n - 1) % 3) + 1)}`} size={18} anchor="end" />}
		</g>
	);
};

/** Inside the left porthole (x -90): Dee's face peering in, smiling. Cue: she appears. */
const PortholeDee: React.FC<DetailProps> = ({steps, frame}) => {
	const t = steps.length ? step(steps, 0) : 99;
	if (t < 0) return null;
	const u = clamp(t / 10);
	return (
		<g transform={`translate(-90 ${W(360)})`} opacity={u}>
			<circle r={34} fill="#9fb8c8" />
			<g transform={`translate(${(1 - u) * -26 + Math.sin(frame * 0.05) * 2} 6)`}>
				<path d="M-34 34 Q-30 10 0 8 Q30 10 34 34 Z" fill="#7a52a8" />
				<circle cx={0} cy={-10} r={18} fill={SKIN} />
				<path d="M-18 -14 Q-16 -34 4 -30 Q18 -28 18 -16 Q4 -24 -18 -14 Z" fill="#2a2024" />
				<circle cx={-20} cy={-26} r={8} fill="#2a2024" />
				<circle cx={8} cy={-11} r={2.4} fill="#1a1314" />
				<path d="M2 -2 Q8 2 13 -2" fill="none" stroke="#1a1314" strokeWidth={2} />
			</g>
			<circle r={34} fill="none" stroke="#4f646c" strokeWidth={8} />
		</g>
	);
};

/** Inside the left porthole (x -90): an infected face pressed to the glass, milky eyes, blood at the mouth, a grey palm flat on the pane. Cue: it lurches into view. */
const PortholeInfected: React.FC<DetailProps> = ({steps, frame}) => {
	const t = steps.length ? step(steps, 0) : 99;
	if (t < 0) return null;
	const u = clamp(t / 6);
	const sway = Math.sin(frame * 0.07) * 1.5;
	return (
		<g transform={`translate(-90 ${W(360)})`}>
			{/* the dark corridor behind, so the grey face reads */}
			<circle r={34} fill="#1c262c" />
			<g transform={`translate(${(1 - u) * -30 + sway} 4) scale(1.15)`} opacity={u}>
				<path d="M-34 34 Q-30 12 0 10 Q30 12 34 34 Z" fill="#5a3a74" />
				<circle cx={0} cy={-8} r={20} fill="#8d9a86" />
				<path d="M-20 -12 Q-18 -34 4 -30 Q18 -28 20 -14 Q4 -22 -20 -12 Z" fill="#1e1a18" />
				{/* sunken sockets, milky eyes */}
				<ellipse cx={-6} cy={-6} rx={6} ry={5} fill="#2c2a24" />
				<ellipse cx={9} cy={-6} rx={6} ry={5} fill="#2c2a24" />
				<ellipse cx={-6} cy={-6} rx={3.4} ry={3} fill="#dde0d2" />
				<ellipse cx={9} cy={-6} rx={3.4} ry={3} fill="#dde0d2" />
				<path d="M-6 6 Q2 3 9 6 Q6 15 1 15 Q-4 14 -6 6 Z" fill="#1e0a0a" />
				<path d="M4 14 q1 8 -1 12 q4 -4 4 -12 Z" fill="#7a1616" />
				<path d="M-14 0 l5 3 M12 -14 l5 4" stroke="#4e5a46" strokeWidth={1.5} />
			</g>
			{/* a grey palm flat against the glass, fogging it */}
			<g opacity={u} transform={`translate(${14 + sway * 0.5} 10)`}>
				<ellipse cx={0} cy={0} rx={14} ry={16} fill="#8d9a86" opacity={0.9} />
				{[-9, -3, 3, 9].map((x, i) => (
					<rect key={i} x={x - 2.5} y={-30 + Math.abs(x) * 0.5} width={5} height={18} rx={2.5} fill="#8d9a86" opacity={0.9} />
				))}
				<ellipse cx={0} cy={2} rx={22} ry={24} fill="#dfe9ee" opacity={0.18} />
			</g>
			<circle r={34} fill="#cfe2ec" opacity={0.05} />
			<circle r={34} fill="none" stroke="#4f646c" strokeWidth={8} />
		</g>
	);
};

/** The porthole covered from outside: a purple sleeve slides over the glass (cue 1) and presses flat (cue 2). */
const PortholeSleeve: React.FC<DetailProps> = ({steps}) => {
	const c = step(steps, 0), p = step(steps, 1);
	if (steps.length && c < 0) return null;
	const cover = steps.length ? clamp(c / 12) : 1;
	const flat = steps.length ? clamp(p / 8) : 1;
	return (
		<g transform={`translate(-90 ${W(360)})`}>
			<circle r={34} fill="#9fb8c8" />
			<g transform={`translate(${(1 - cover) * -60} 0)`}>
				<ellipse rx={34 + flat * 4} ry={34} fill="#5e3d86" />
				{range(4).map((i) => (
					<path key={i} d={`M${-30 + i * 16} -30 Q${-24 + i * 16 + (1 - flat) * 10} 0 ${-30 + i * 16} 30`} fill="none" stroke="#4a2e6c" strokeWidth={3 - flat * 2} />
				))}
				{flat > 0.5 && <path d="M-26 -10 Q0 -16 26 -6" stroke="#8a6ab8" strokeWidth={3} fill="none" opacity={(flat - 0.5) * 2} />}
			</g>
			<circle r={34} fill="none" stroke="#4f646c" strokeWidth={8} />
			{p >= 0 && <Tag x={50} y={-50} t={p} text="PURPLE SLEEVE" size={13} />}
		</g>
	);
};

// ================================================================ Ward 3: room details

/** Wall clock (x 0.9). Without cues it shows ~2:00. Cue: the hands race forward (time passes while you watch). */
const clockFace = (h: number, m: number, sec: number) => (
	<g transform={`translate(0 ${W(205)})`}>
		<circle r={44} fill="#2d3133" />
		<circle r={38} fill="#ecebe4" />
		{range(12).map((i) => (
			<rect key={i} x={-1.5} y={-35} width={3} height={i % 3 ? 5 : 9} fill="#3a3e40" transform={`rotate(${i * 30})`} />
		))}
		<rect x={-2.5} y={-20} width={5} height={22} rx={2} fill="#1d2022" transform={`rotate(${(h % 12) * 30 + m * 0.5})`} />
		<rect x={-2} y={-30} width={4} height={32} rx={2} fill="#1d2022" transform={`rotate(${m * 6})`} />
		<rect x={-0.8} y={-32} width={1.6} height={36} fill="#c0392b" transform={`rotate(${sec * 6})`} />
		<circle r={3} fill="#c0392b" />
	</g>
);
/** Wall clock (x 0.9) at 2:04. Cue: the hands race to 4:29: you watched him sleep for a while. */
const ClockPassing: React.FC<DetailProps> = ({frame, steps}) => {
	const t = step(steps, 0);
	const mins = 2 * 60 + 4 + (t < 0 ? 0 : prog(steps, 0, 80) * 145); // 2:04 → 4:29
	return (
		<g>
			{clockFace(Math.floor(mins / 60), mins % 60, (frame / 30) % 60)}
			{t >= 0 && <Tag x={56} y={W(198)} t={t - 10} text={t < 80 ? 'TIME PASSES' : '4:29 AM'} size={16} />}
		</g>
	);
};
/** Wall clock (x 0.9) at 4:51, ticking. */
const Clock0451: React.FC<DetailProps> = ({frame}) => clockFace(4, 51 + (frame / 30) / 60, (frame / 30) % 60);
/** Wall clock (x 0.9) at 1:59. Cue: the second hand sweeps up to exactly 2:00. */
const Clock0200: React.FC<DetailProps> = ({frame, steps}) => {
	// "exactly two": the second hand sweeps up to 12 on the cue
	const t = step(steps, 0);
	const sec = t < 0 ? 52 + (frame / 30) % 8 : Math.min(60, 52 + t / 4);
	return clockFace(sec >= 60 ? 2 : 1, sec >= 60 ? 0 : 59, sec % 60);
};

/** The wall code: two taps, a pause, one tap. Cues alternate the pattern: even = "tap tap", odd = "tap". */
const tapRings = (steps: number[], at: (i: number) => [number, number]) =>
	steps.map((t, i) =>
		i % 2 === 0 ? (
			<g key={i}>
				<Rings x={at(0)[0]} y={at(0)[1]} t={t} r={34} />
				<Rings x={at(1)[0]} y={at(1)[1]} t={t - 8} r={34} />
			</g>
		) : (
			<Rings key={i} x={at(2)[0]} y={at(2)[1]} t={t} r={34} />
		),
	);
/** The wall code pencilled on Theo's wall (x = the tapper's hand). Cues alternate the pattern: tap tap, then tap. */
const WallTaps: React.FC<DetailProps> = ({steps}) => {
	const dots: [number, number][] = [[0, W(520)], [24, W(520)], [76, W(520)]];
	const tapped = steps.filter((t) => t >= 0).length;
	return (
		<g>
			{/* the code pencilled on the wall: two, pause, one */}
			<g fill="#3a403c" opacity={0.65}>
				{dots.map(([x, y], i) => (
					<circle key={i} cx={x} cy={y} r={6} />
				))}
				<path d={`M40 ${W(520)} h22`} stroke="#3a403c" strokeWidth={3} strokeDasharray="4 4" />
			</g>
			{tapRings(steps, (i) => dots[i])}
			{tapped > 0 && <Tag x={38} y={W(450)} t={Math.max(0, ...steps.filter((t) => t >= 0)) > 2 ? 40 : 0} text="TAP TAP · TAP = I'M HERE" size={15} anchor="middle" />}
		</g>
	);
};
/** The same code tapped on a sleeve (no pencil marks): rings around the prop's spot at arm height. */
const ArmTaps: React.FC<DetailProps> = ({steps}) => <g>{tapRings(steps, (i) => [[0, -250], [12, -250], [34, -250]][i] as [number, number])}</g>;

/** A box of jelly cups from the hospital kitchen. Cue: it's dropped onto the floor. */
const JellyBox: React.FC<DetailProps> = ({steps}) => {
	const t = steps.length ? step(steps, 0) : 99;
	if (t < 0) return null;
	const y = t < 8 ? -160 * (1 - (t / 8) ** 2) : t < 12 ? -8 * Math.sin(((t - 8) / 4) * Math.PI) : 0;
	return (
		<g transform={`translate(0 ${y})`}>
			{[-40, -14, 12, 38].map((x, i) => (
				<g key={x}>
					<path d={`M${x - 11} -96 h22 l-3 22 h-16 Z`} fill={['#e8862a', '#c43b3b', '#5aa84a', '#e8862a'][i]} />
					<rect x={x - 12} y={-98} width={24} height={4} fill="#f2f2ec" />
				</g>
			))}
			<rect x={-70} y={-80} width={140} height={80} fill="#b08a5a" />
			<path d="M-70 -80 l-18 -22 h40 l18 22 Z M70 -80 l18 -22 h-40 l-18 22 Z" fill="#9a764a" />
			<rect x={-54} y={-58} width={108} height={30} fill="#efe6d0" />
			<text x={0} y={-37} textAnchor="middle" fill="#3a2e22" style={{font: `700 17px ${DIN}`, letterSpacing: 1}}>
				JELLY CUPS ×48
			</text>
			{t < 18 && t >= 8 && <Rings x={0} y={-4} t={t - 8} r={70} color="#cdbb9a" />}
		</g>
	);
};

/** Lockdown shutter over the ward window (x -1.55, the window's centre). Cue: it slams down. */
const WindowShutter: React.FC<DetailProps> = ({steps}) => {
	const t = steps.length ? step(steps, 0) : 99;
	if (t < 0) return <rect x={-175} y={W(132)} width={350} height={16} fill="#4a5054" />;
	const h = 340 * clamp(t / 7) ** 2;
	return (
		<g>
			<rect x={-175} y={W(132)} width={350} height={16} fill="#4a5054" />
			<rect x={-170} y={W(146)} width={340} height={h} fill="#6c7377" />
			{range(Math.floor(h / 20)).map((i) => (
				<rect key={i} x={-170} y={W(146) + i * 20 + 14} width={340} height={4} fill="#4f565a" />
			))}
		</g>
	);
};

/** Hospital bed, side on: the patient sits on its foot end; it runs back to the headboard, pillow and IV stand. Long enough to lie on. */
const PatientBed: React.FC<{ink?: string; facing: 1 | -1; frame?: number}> = ({ink, facing, frame = 0}) => {
	const c = (hex: string) => ink ?? hex;
	return (
		<g transform={`scale(${facing} 1)`}>
			<rect x={-540} y={-SEAT - 6} width={600} height={34} rx={12} fill={c('#dfe3e4')} />
			<rect x={-540} y={-SEAT + 26} width={600} height={12} fill={c('#9aa3a6')} />
			<rect x={-470} y={-SEAT - 44} width={420} height={8} rx={4} fill={c('#b8c0c2')} opacity={ink ? 1 : 0.9} />
			{[-460, -320, -180, -60].map((x) => (
				<rect key={x} x={x} y={-SEAT - 44} width={6} height={40} fill={c('#b8c0c2')} />
			))}
			<rect x={-556} y={-SEAT - 140} width={18} height={SEAT + 140} rx={6} fill={c('#7b8689')} />
			<rect x={-520} y={-SEAT + 38} width={10} height={SEAT - 50} fill={c('#5f686b')} />
			<rect x={34} y={-SEAT + 38} width={10} height={SEAT - 50} fill={c('#5f686b')} />
			{[-515, 39].map((x) => (
				<circle key={x} cx={x} cy={-10} r={10} fill={c('#2a2e30')} />
			))}
			{/* pillow at the head end */}
			<path d={`M-534 ${-SEAT - 6} Q-540 ${-SEAT - 52} -470 ${-SEAT - 50} L-400 ${-SEAT - 44} Q-376 ${-SEAT - 24} -390 ${-SEAT - 6} Z`} fill={c('#f1f2ee')} />
			{/* IV stand with a drip bag, line down to the patient */}
			<rect x={-612} y={-470} width={6} height={470} fill={c('#9aa4a8')} />
			<rect x={-634} y={-476} width={50} height={6} fill={c('#9aa4a8')} />
			<path d="M-624 -470 h34 v62 q0 14 -17 14 q-17 0 -17 -14 Z" fill={c('#d9ecf2')} opacity={ink ? 1 : 0.9} />
			<rect x={-613} y={-394} width={8} height={26} rx={3} fill={c('#e8f2f6')} />
			{!ink && frame % 40 < 20 && <circle cx={-609} cy={-390 + (frame % 40)} r={2.5} fill="#9fd0ea" />}
			{!ink && <path d="M-609 -368 C-600 -260 -200 -300 -30 -250" fill="none" stroke="#c8dde4" strokeWidth={2.5} opacity={0.8} />}
			<path d="M-640 -4 h68 l-34 -14 Z" fill={c('#6e787b')} />
		</g>
	);
};

/** Theo's bed (x 2): he sits on its foot end facing left and lies back along it, head on the pillow by the IV. */
const TheoBed: React.FC<DetailProps> = ({frame}) => <PatientBed facing={-1} frame={frame} />;

/** Theo's chart on the headwall (x 3.39): post-op, IV fluids, no transfer for 14 days. Cue: the 14 DAYS line is circled. */
const BedChart: React.FC<DetailProps> = ({steps}) => {
	const t = step(steps, 0);
	const lines = ['THEO A. · AGE 10', 'POST-OP: BOWEL', 'IV FLUIDS · CONT.', 'BED REST', 'NO TRANSFER 14 DAYS'];
	return (
		<g transform={`translate(-45 ${W(420)})`}>
			<rect x={0} y={0} width={90} height={120} fill="#e8e4d6" />
			<rect x={30} y={-6} width={30} height={10} rx={3} fill="#7a766c" />
			{lines.map((l, i) => (
				<text key={i} x={6} y={20 + i * 20} fill={i === 4 ? '#8a1e18' : '#3a3630'} style={{font: `700 ${i === 4 ? 8.5 : 9}px ${MONO}`}}>
					{l}
				</text>
			))}
			{t >= 0 && <ellipse cx={45} cy={97} rx={46 * clamp(t / 8) + 2} ry={10} fill="none" stroke="#e0402e" strokeWidth={2.5} />}
		</g>
	);
};

const WARD: Record<string, DetailDef> = {
	bed_chart: {draw: BedChart, focus: {y: GROUND - 480, zoom: 6}},
	theo_bed: {draw: TheoBed},
	maglock: {draw: Maglock, focus: {y: GROUND - 200, zoom: 3.2}},
	door_chain: {draw: DoorChain, focus: {y: GROUND - 570, zoom: 2.6}},
	door_unchain: {draw: DoorUnchain},
	door_brackets: {draw: DoorBrackets, focus: {x: 200, y: GROUND - 653, zoom: 3.4}},
	door_bar: {draw: DoorBar},
	door_bar_off: {draw: DoorBarOff},
	door_open: {draw: DoorOpen},
	door_opening: {draw: DoorOpening},
	door_knock: {draw: DoorKnock},
	porthole_dee: {draw: PortholeDee, focus: {x: -90, y: GROUND - 360, zoom: 4}},
	porthole_infected: {draw: PortholeInfected, focus: {x: -90, y: GROUND - 360, zoom: 4}},
	porthole_sleeve: {draw: PortholeSleeve, focus: {x: -90, y: GROUND - 360, zoom: 4.6}},
	clock_passing: {draw: ClockPassing, focus: {y: GROUND - 205, zoom: 4}},
	clock_0200: {draw: Clock0200, focus: {y: GROUND - 205, zoom: 4}},
	clock_0451: {draw: Clock0451, focus: {y: GROUND - 205, zoom: 4}},
	wall_taps: {draw: WallTaps, focus: {x: 38, y: GROUND - 520, zoom: 3.6}},
	arm_taps: {draw: ArmTaps, front: true},
	jelly_box: {draw: JellyBox},
	window_shutter: {draw: WindowShutter},
};

// ================================================================ Porters' lodge (security office)
// Desk top at y W(636) (x 440..1340 px); radio x -2.96; tube station x 3.6; CCTV tiles 172x136 at x 518+184c, y 128+150r.

/** The phone propped against the mug on the desk (x 1.45). Cue 1: it buzzes, UNKNOWN NUMBER 1:40. Cue 2: VOICEMAIL. */
const DeskPhone: React.FC<DetailProps> = ({frame, steps}) => {
	const ring = step(steps, 0), vm = step(steps, 1);
	const buzz = ring >= 0 && vm < 0 && Math.floor(ring / 14) % 2 === 0 ? Math.sin(frame * 3.1) * 3 : 0;
	const lit = ring >= 0;
	return (
		<g transform={`translate(${buzz} ${W(636)}) rotate(-10)`}>
			<rect x={-34} y={-122} width={68} height={122} rx={10} fill="#141618" />
			<rect x={-29} y={-114} width={58} height={104} rx={5} fill={lit ? '#dfe9f2' : '#1c2226'} />
			{lit && (
				<g style={{font: `400 11px ${MONO}`}} fill="#1a2430" textAnchor="middle">
					<text x={0} y={-90} style={{font: `700 22px ${MONO}`}}>1:40</text>
					{vm < 0 ? (
						<>
							<text x={0} y={-66}>INCOMING</text>
							<text x={0} y={-52} fill="#b0302a">UNKNOWN</text>
							<text x={0} y={-40} fill="#b0302a">NUMBER</text>
							<circle cx={0} cy={-24} r={7} fill="#3aa860" />
						</>
					) : (
						<>
							<text x={0} y={-66}>VOICEMAIL</text>
							<text x={0} y={-52}>(1) · 0:41</text>
							<rect x={-20} y={-40} width={40} height={14} rx={7} fill="#2f63b0" />
							<path d="M-4 -37 l9 4 -9 4 Z" fill="#fff" />
						</>
					)}
				</g>
			)}
			{ring >= 0 && vm < 0 && Math.floor(ring / 14) % 2 === 0 && (
				<path d="M-46 -90 q-8 20 0 40 M46 -90 q8 20 0 40 M-56 -96 q-12 26 0 52 M56 -96 q12 26 0 52" fill="none" stroke="#f4efe6" strokeWidth={3} opacity={0.7} />
			)}
		</g>
	);
};

const Capsule: React.FC<{note?: boolean}> = ({note = true}) => (
	<g>
		<rect x={-52} y={-17} width={104} height={34} rx={16} fill="#cfe6ee" opacity={0.9} />
		{note && <rect x={-36} y={-9} width={60} height={18} rx={8} fill="#f2ecd8" />}
		<rect x={32} y={-17} width={20} height={34} rx={8} fill="#b8362a" />
		<rect x={-52} y={-12} width={104} height={5} rx={2} fill="#fff" opacity={0.4} />
	</g>
);

/** Pneumatic tube station (x 3.6). Cue 1: a capsule shoots down the tube and thuds into the tray. Cue 2: it's taken. */
const CapsuleArrive: React.FC<DetailProps> = ({steps}) => {
	const t = steps.length ? step(steps, 0) : -1;
	const gone = step(steps, 1) >= 0;
	if (t < 0 || gone) return null;
	const y = t < 8 ? -600 * (1 - (t / 8) ** 2) : t < 12 ? -10 * Math.sin(((t - 8) / 4) * Math.PI) : 0;
	return (
		<g>
			<g transform={`translate(0 ${W(389) + y}) rotate(${t < 8 ? 90 : -6})`}>
				<Capsule />
			</g>
			{t >= 8 && <Rings x={0} y={W(400)} t={t - 8} r={80} />}
			{t >= 8 && <Tag x={-100} y={W(470)} t={t - 10} text="STATION 4 · CAPSULE IN" size={16} anchor="end" />}
		</g>
	);
};

/** The station's little display: where the capsule came from. Cue: SENDER B1 · PATHOLOGY, blinking. */
const TubeDisplay: React.FC<DetailProps> = ({frame, steps}) => {
	const t = step(steps, 0);
	return (
		<g transform={`translate(0 ${W(190)})`}>
			<rect x={-62} y={4} width={124} height={132} rx={6} fill="#10161a" />
			<g style={{font: `400 13px ${MONO}`}} fill="#7fe8a8" textAnchor="middle">
				<text x={0} y={28}>STN 4 · RX</text>
				<text x={0} y={50} opacity={0.6}>LAST: 00:02</text>
				{t >= 0 && (
					<g opacity={Math.floor(frame / 10) % 2 ? 1 : 0.55} fill="#ffb84a">
						<text x={0} y={82} style={{font: `700 20px ${MONO}`}}>FROM B1</text>
						<text x={0} y={104}>PATHOLOGY</text>
						<text x={0} y={124} opacity={0.8}>×{3}  SAME STN</text>
					</g>
				)}
			</g>
		</g>
	);
};

/** The opened capsule on the desk (x 2.6) and the ID badge from it. Cue 1: the badge slides out. Cue 2: the scratched photo is called out. Cue 3: PATHOLOGY B1 circled. */
const BadgeOpen: React.FC<DetailProps> = ({steps}) => {
	const out = steps.length ? prog(steps, 0, 16) : 1;
	const scratched = step(steps, 1);
	const ring = step(steps, 2);
	return (
		<g transform={`translate(0 ${W(636)})`}>
			<g transform="translate(-90 -16) rotate(8)">
				<Capsule note={false} />
			</g>
			<g transform={`translate(${-60 + out * 80} ${-20 - out * 110}) rotate(${-6 + out * 4})`}>
				<rect x={-50} y={-72} width={100} height={144} rx={8} fill="#f2f0ea" />
				<rect x={-50} y={-72} width={100} height={26} rx={8} fill="#2f5d86" />
				<text x={0} y={-54} textAnchor="middle" fill="#fff" style={{font: `700 13px ${DIN}`, letterSpacing: 2}}>ST. ALDRIC'S</text>
				{/* the photo, scratched out */}
				<rect x={-30} y={-40} width={60} height={64} fill="#b8b4aa" />
				<circle cx={0} cy={-16} r={13} fill="#8a8478" />
				<path d="M-24 22 q24 -26 48 0" fill="#8a8478" />
				{range(9).map((i) => (
					<path key={i} d={`M${-30 + rand(i) * 10} ${-40 + i * 8} L${30 - rand(i + 3) * 10} ${-34 + i * 7 + rand(i + 5) * 8}`} stroke="#2a2a2e" strokeWidth={3} />
				))}
				<rect x={-38} y={32} width={76} height={6} fill="#c8c4b8" />
				<text x={0} y={56} textAnchor="middle" fill="#b0302a" style={{font: `700 15px ${DIN}`, letterSpacing: 1}}>PATHOLOGY · B1</text>
				{ring >= 0 && <ellipse cx={0} cy={51} rx={50 * clamp(ring / 8) + 4} ry={14} fill="none" stroke="#e0402e" strokeWidth={3} />}
			</g>
			{scratched >= 0 && <Tag x={80} y={-230} t={scratched} text="PHOTO: SCRATCHED OUT" size={15} />}
			{ring >= 0 && <Tag x={80} y={-196} t={ring} text="ONLY: PATHOLOGY, B1" size={15} color="#ffb0a0" />}
		</g>
	);
};

/** The desk radio (x -2.96). Cue: it clicks on: the dial lights and the speaker pulses with the broadcast. */
const DeskRadio: React.FC<DetailProps> = ({frame, steps}) => {
	const on = steps.length === 0 || step(steps, 0) >= 0;
	return (
		<g transform={`translate(0 ${W(592)})`}>
			<rect x={-58} y={0} width={116} height={44} rx={6} fill="#2e3234" />
			<rect x={-50} y={8} width={44} height={28} rx={3} fill={on ? '#ffcf6a' : '#3a3420'} />
			{range(5).map((i) => (
				<rect key={i} x={6 + i * 9} y={8} width={4} height={28} fill="#1a1c1e" />
			))}
			<circle cx={-40} cy={-4} r={4} fill={on ? '#7fe8a8' : '#2a3a30'} />
			{on &&
				range(3).map((i) => {
					const u = ((frame / 20 + i / 3) % 1);
					return <path key={i} d={`M${60 + u * 40} ${-10 - u * 10} q${16 + u * 20} ${30 + u * 10} 0 ${60 + u * 20}`} fill="none" stroke="#f4efe6" strokeWidth={3} opacity={0.6 * (1 - u)} />;
				})}
		</g>
	);
};

/** CCTV: one feed drawn over a tile of the monitor wall, as an insert. Tile 5's centre is the prop's origin (x -1.323). */
const TILE = {w: 172, h: 136, top: W(278)};
const Feed: React.FC<{label: string; frame: number; children: React.ReactNode; id: string}> = ({label, frame, children, id}) => (
	<g>
		<clipPath id={id}>
			<rect x={-86} y={TILE.top} width={TILE.w} height={TILE.h} />
		</clipPath>
		<g clipPath={`url(#${id})`}>
			<rect x={-86} y={TILE.top} width={TILE.w} height={TILE.h} fill="#5b6e68" />
			{/* corridor in perspective: far wall, floor, doors down the side */}
			<path d={`M-86 ${TILE.top + TILE.h} L-24 ${TILE.top + 58} L24 ${TILE.top + 58} L86 ${TILE.top + TILE.h} Z`} fill="#7c8f88" />
			<rect x={-24} y={TILE.top + 18} width={48} height={40} fill="#4b5c57" />
			{children}
			{range(12).map((k) => (
				<rect key={k} x={-86} y={TILE.top + k * 11.4} width={TILE.w} height={2} fill="#000" opacity={0.18} />
			))}
			<rect x={-86} y={TILE.top + ((frame * 3) % TILE.h)} width={TILE.w} height={8} fill="#fff" opacity={0.06} />
		</g>
		<text x={-80} y={TILE.top + 12} fill="#e6f2f8" style={{font: `400 9px ${MONO}`}}>{label}</text>
		<circle cx={74} cy={TILE.top + 9} r={3.5} fill="#ff3a2a" opacity={Math.floor(frame / 15) % 2 ? 1 : 0.3} />
	</g>
);
const tiny = (id: string, color: string, skin: 'normal' | 'zombie' = 'zombie') => ({id, name: '', hat: 'none' as const, color, skin});
/** A small figure on a CCTV feed. */
const Mini: React.FC<{x: number; y: number; s: number; action: string; f: number; facing?: 1 | -1; id: string; color?: string; ink?: string}> = ({x, y, s, action, f, facing = 1, id, color = '#6a7a8a', ink = '#1c2422'}) => (
	<g transform={`translate(${x} ${y})`}>
		<Person cast={tiny(id, color)} pose={{...sample(action, f), ls: 1.3, rs: 1.25, le: 0.2, re: 0.2}} facing={facing} expression="neutral" scale={s} ink={ink} />
	</g>
);

/** Rule 3 on camera: a dead porter still pushing an empty bed down the hall. */
const CctvPorter: React.FC<DetailProps> = ({frame}) => {
	const x = -110 + ((frame * 0.55) % 230);
	return (
		<Feed label="CAM 07 · MAIN CORR" frame={frame} id="cctvPorter">
			<g transform={`translate(${x} ${TILE.top + 122})`}>
				<rect x={10} y={-30} width={54} height={10} fill="#d8e0dc" />
				<rect x={12} y={-20} width={4} height={18} fill="#1c2422" />
				<rect x={58} y={-20} width={4} height={18} fill="#1c2422" />
				<circle cx={14} cy={-1} r={3} fill="#1c2422" />
				<circle cx={60} cy={-1} r={3} fill="#1c2422" />
				<g transform="translate(0 0)">
					<Person cast={tiny('porterz', '#6a7a8a')} pose={{...sample('push', frame), ls: 1.3, rs: 1.35, le: 0.3, re: 0.3}} facing={1} expression="neutral" scale={0.11} ink="#1c2422" />
				</g>
			</g>
			<text x={-80} y={TILE.top + 130} fill="#e6f2f8" style={{font: `400 8px ${MONO}`}}>21:47:{String(Math.floor(frame / 30) % 60).padStart(2, '0')}</text>
		</Feed>
	);
};

/** Rule 3: a nurse with grey hands still doing rounds: walks, stops at each door, looks in, walks on. */
const CctvNurse: React.FC<DetailProps> = ({frame}) => {
	const cyc = frame % 120;
	const stop = cyc > 60;
	const x = -70 + Math.floor(frame / 120) * 50 + (stop ? 50 : (cyc / 60) * 50);
	return (
		<Feed label="CAM 03 · WARD 5" frame={frame} id="cctvNurse">
			{[-50, 0, 50, 100].map((dx) => (
				<rect key={dx} x={dx - 8} y={TILE.top + 70} width={16} height={46} fill="#43534e" />
			))}
			<g transform={`translate(${((x + 90) % 180) - 90} ${TILE.top + 124})`}>
				<Person cast={tiny('nursez', '#a066e0')} pose={stop ? {...sample('peek', frame), rs: 1.1, re: 0.6} : sample('walk', frame)} facing={1} expression="neutral" scale={0.13} ink="#1c2422" />
				{/* grey hands: the only colour on the feed */}
				<circle cx={stop ? 13 : 4} cy={stop ? -42 : -34} r={3} fill="#a8b0a8" />
			</g>
		</Feed>
	);
};

/** Day 30: the main corridor packed with them, walking their rounds. */
const CctvCrowd: React.FC<DetailProps> = ({frame}) => (
	<Feed label="CAM 01 · MAIN CORR" frame={frame} id="cctvCrowd">
		{range(14).map((i) => {
			const depth = rand(i + 2);
			const x = (((i * 37 + frame * (0.2 + depth * 0.25)) % 220) - 110);
			return <Mini key={i} id={`cz${i}`} x={x} y={TILE.top + 70 + depth * 60} s={0.05 + depth * 0.06} action="walk" f={frame * 0.6 + i * 7} facing={i % 3 ? 1 : -1} />;
		})}
	</Feed>
);

const tileAt = (i: number) => ({x: 518 + (i % 4) * 184 - 788, y: W(128 + Math.floor(i / 4) * 150)});
/** Flicking through the cameras: each cue jumps the red selection box to the next feed with a burst of static. */
const CctvCycle: React.FC<DetailProps> = ({frame, steps}) => {
	const order = [0, 5, 10, 3, 6, 9];
	const n = steps.filter((t) => t >= 0).length;
	const last = n ? steps[n - 1] : 99;
	const {x, y} = tileAt(order[n % order.length]);
	return (
		<g>
			{last < 8 && (
				<g opacity={1 - last / 8}>
					{range(30).map((k) => (
						<rect key={k} x={x + rand(k + frame) * 160} y={y + rand(k * 3 + frame) * 130} width={12} height={3} fill="#e8eef0" />
					))}
				</g>
			)}
			<rect x={x - 4} y={y - 4} width={180} height={144} fill="none" stroke="#e0402e" strokeWidth={5} />
		</g>
	);
};

/** Two wings cut from the generators: their six monitors die one by one. Cue: the wings go dark. */
const CctvWings: React.FC<DetailProps> = ({steps}) => {
	const t = step(steps, 0);
	return (
		<g>
			{[2, 3, 6, 7, 10, 11].map((i, k) => {
				const {x, y} = tileAt(i);
				return t >= k * 5 ? (
					<g key={i}>
						<rect x={x} y={y} width={172} height={136} fill="#060708" />
						<text x={x + 86} y={y + 74} textAnchor="middle" fill="#6a6e70" style={{font: `400 12px ${MONO}`}}>NO SIGNAL</text>
					</g>
				) : null;
			})}
			{t >= 0 && <Tag x={tileAt(3).x + 172} y={tileAt(3).y - 14} t={t - 10} text="EAST WING + THEATRES: DARK" size={18} anchor="end" />}
		</g>
	);
};

/** The generator fuel panel, over the bottom-right monitor (x 1.508). Cue 1: the needle drops, alarm. Cue 2: VALVE B1 STUCK SHUT. */
const FuelGauge: React.FC<DetailProps> = ({frame, steps}) => {
	const drop = steps.length ? prog(steps, 0, 30) : 1;
	const stuck = step(steps, 1);
	const a = -60 + 120 * (0.72 - 0.5 * drop); // needle, degrees from straight up
	const alarm = drop > 0.2 && Math.floor(frame / 8) % 2 === 0;
	return (
		<g transform={`translate(0 ${W(428)})`}>
			<rect x={-86} y={0} width={172} height={136} fill="#1a1d20" />
			<text x={0} y={18} textAnchor="middle" fill="#cfd6d8" style={{font: `700 13px ${DIN}`, letterSpacing: 2}}>GENERATOR FUEL</text>
			<path d="M-52 92 A56 56 0 0 1 52 92" fill="none" stroke="#3a4044" strokeWidth={12} />
			<path d="M-52 92 A56 56 0 0 1 -38 54" fill="none" stroke="#c43b2e" strokeWidth={12} />
			<text x={-58} y={110} fill="#c43b2e" style={{font: `700 11px ${MONO}`}}>E</text>
			<text x={50} y={110} fill="#cfd6d8" style={{font: `700 11px ${MONO}`}}>F</text>
			<line x1={0} y1={92} x2={0} y2={44} stroke="#f2f2ec" strokeWidth={4} strokeLinecap="round" transform={`rotate(${a} 0 92)`} />
			<circle cx={0} cy={92} r={6} fill="#f2f2ec" />
			<circle cx={70} cy={14} r={6} fill={alarm ? '#ff3a2a' : '#4a1a16'} />
			{stuck >= 0 && (
				<g opacity={Math.floor(frame / 10) % 2 ? 1 : 0.6}>
					<rect x={-80} y={112} width={160} height={20} fill="#5a1410" />
					<text x={0} y={127} textAnchor="middle" fill="#ffd0c8" style={{font: `700 12px ${MONO}`}}>B1 VALVE: STUCK SHUT</text>
				</g>
			)}
		</g>
	);
};

/** Nurse-call override panel on the desk (x -1.1). Cue: you flip every Ward 2 switch; the bells light up one by one. */
const CallPanel: React.FC<DetailProps> = ({frame, steps}) => {
	const t = step(steps, 0);
	return (
		<g transform={`translate(0 ${W(636)})`}>
			<path d="M-120 0 L-110 -96 L110 -96 L120 0 Z" fill="#3a3f42" />
			<text x={0} y={-78} textAnchor="middle" fill="#cfd6d8" style={{font: `700 13px ${DIN}`, letterSpacing: 2}}>NURSE CALL · WARD 2</text>
			{range(12).map((i) => {
				const on = t >= i * 2;
				const x = -96 + i * 17.5;
				return (
					<g key={i}>
						<circle cx={x} cy={-58} r={5} fill={on ? (Math.floor((frame + i * 3) / 6) % 2 ? '#ff4a3a' : '#7a1e1a') : '#2a1c1c'} />
						<rect x={x - 4} y={-42} width={8} height={26} rx={2} fill="#1d2022" />
						<rect x={x - 5} y={on ? -42 : -28} width={10} height={12} rx={2} fill={on ? '#e0402e' : '#9aa0a2'} />
					</g>
				);
			})}
			{t >= 0 && <Tag x={0} y={-120} t={t - 20} text="ALL 12 BELLS: ON" size={18} anchor="middle" />}
		</g>
	);
};

// ================================================================ Ambulance bay (ambulance x 3.6, A&E doors x -2)

/** The ambulance. Cue: it swings into the bay and brakes, light bar flashing, no siren. Without cues: parked. */
const Ambulance: React.FC<DetailProps> = ({frame, steps}) => {
	const t = steps.length ? step(steps, 0) : 99;
	const u = t < 0 ? 0 : clamp(t / 40);
	const x = (1 - (1 - (1 - u) ** 3)) * 1500 * (t < 0 ? 1 : 1);
	const pitch = t >= 36 && t < 48 ? Math.sin(((t - 36) / 12) * Math.PI) * 1.5 : 0; // nose dips as it brakes
	const on = Math.floor(frame / 6) % 2;
	if (t < 0) return null;
	return (
		<g transform={`translate(${x} ${W(866)}) rotate(${pitch} 300 0)`}>
			<path d="M-320 -40 L-320 -330 Q-320 -350 -300 -350 L150 -350 L150 -40 Z" fill="#e8e8e2" />
			<path d="M150 -280 L250 -280 Q300 -270 320 -200 L330 -120 L330 -40 L150 -40 Z" fill="#e8e8e2" />
			<path d="M170 -262 L248 -262 Q284 -250 300 -200 L170 -200 Z" fill="#202a36" />
			<rect x={-320} y={-180} width={650} height={44} fill="#2a8a4a" />
			{range(13).map((i) => (
				<rect key={i} x={-320 + i * 50} y={-180} width={25} height={44} fill="#e4c43a" />
			))}
			<rect x={-300} y={-330} width={170} height={130} rx={4} fill="none" stroke="#b8bcb8" strokeWidth={4} />
			<rect x={-120} y={-372} width={120} height={22} rx={6} fill={on ? '#5f8fff' : '#1a2a50'} />
			<rect x={0} y={-372} width={120} height={22} rx={6} fill={on ? '#401818' : '#ff4a40'} />
			<rect x={312} y={-110} width={20} height={16} rx={4} fill="#fff4d0" />
			{[-200, 220].map((wx) => (
				<g key={wx}>
					<circle cx={wx} cy={-36} r={46} fill="#1d1f22" />
					<circle cx={wx} cy={-36} r={20} fill="#6a6e72" />
					{u < 1 && <path d={`M${wx - 14} -36 h28`} stroke="#9a9ea2" strokeWidth={4} transform={`rotate(${-x * 0.6} ${wx} -36)`} />}
				</g>
			))}
			{t >= 30 && t < 50 && (
				<g fill="#9aa4ae" opacity={0.5 * (1 - (t - 30) / 20)}>
					{range(5).map((i) => (
						<circle key={i} cx={330 + i * 20 + (t - 30) * 3} cy={-10 - rand(i) * 20} r={10 + (t - 30)} />
					))}
				</g>
			)}
		</g>
	);
};

/** The stretcher off the ambulance: a man under a sheet, his grey hand hanging over the rail; a paramedic pushes.
 *  Cue 1: it rolls in to the prop's x. Cue 2: the grey fingers twitch. Insert: the hand. */
const Stretcher: React.FC<DetailProps> = ({frame, steps}) => {
	const roll = step(steps, 0);
	const x = steps.length ? (1 - prog(steps, 0, 60)) * 520 : 0;
	const twitch = step(steps, 1);
	const tw = twitch >= 0 && twitch < 24 ? Math.sin(twitch * 1.4) * 10 : 0;
	const moving = roll >= 0 && roll < 60;
	return (
		<g transform={`translate(${x} 0)`}>
			{/* paramedic at the foot, pushing */}
			<g transform="translate(250 0)">
				<Person cast={{id: 'medic', name: '', hat: 'none', color: '#3f7a5a', skin: 'normal'}} pose={sample(moving ? 'push' : 'idle', frame)} facing={-1} expression="worried" />
			</g>
			<rect x={-190} y={-206} width={400} height={18} rx={6} fill="#c8ccce" />
			<rect x={-180} y={-188} width={10} height={150} fill="#7d8486" />
			<rect x={170} y={-188} width={10} height={150} fill="#7d8486" />
			<rect x={-190} y={-60} width={400} height={8} fill="#7d8486" />
			{[-175, 175].map((wx) => (
				<circle key={wx} cx={wx} cy={-14} r={14} fill="#26292b" />
			))}
			{/* the man under the sheet */}
			<path d="M-170 -206 Q-150 -262 -60 -258 Q60 -250 120 -236 Q180 -230 200 -206 Z" fill="#e8ecee" />
			<circle cx={-168} cy={-232} r={30} fill="#c9b8a8" />
			<path d="M-196 -244 Q-186 -268 -158 -262" fill="none" stroke="#3a3a3a" strokeWidth={10} />
			{/* his arm over the rail: grey to the fingernails */}
			<path d={`M-30 -214 Q-36 -150 -30 -110`} fill="none" stroke="#9aa49c" strokeWidth={22} strokeLinecap="round" />
			<g transform={`translate(-30 -100) rotate(${tw})`}>
				<ellipse rx={16} ry={14} fill="#9aa49c" />
				{[-10, -3, 4, 11].map((fx, i) => (
					<g key={i}>
						<rect x={fx - 3} y={4} width={6} height={18 + (i === 1 ? 3 : 0)} rx={3} fill="#9aa49c" />
						<rect x={fx - 2.5} y={15 + (i === 1 ? 3 : 0)} width={5} height={6} rx={2} fill="#4f5a58" />
					</g>
				))}
			</g>
			{twitch >= 0 && <Tag x={10} y={-130} t={twitch - 2} text="GREY · EVERY NAIL" size={14} />}
		</g>
	);
};

// ================================================================ Sluice room (counter top y W(600); taps' spouts at x 348 / 608 px)

/** The ward tap (x -2.708) dripping into the steel sink: the roof-tank water, still running. */
const TapDrip: React.FC<DetailProps> = ({frame}) => {
	const t = frame % 36;
	return (
		<g>
			{t < 24 && <path d={`M0 ${W(530) + t * 3} q-4 8 0 10 q4 -2 0 -10 Z`} fill="#9fd0ea" />}
			{t >= 24 && <ellipse cx={0} cy={W(598)} rx={(t - 24) * 2} ry={(t - 24) * 0.5} fill="none" stroke="#9fd0ea" strokeWidth={2} opacity={1 - (t - 24) / 12} />}
		</g>
	);
};

const Jug: React.FC<{fill: number; s?: number}> = ({fill, s = 1}) => (
	<g transform={`scale(${s})`}>
		<rect x={0} y={-98} width={60} height={96} rx={10} fill="#c8dfe8" opacity={0.55} />
		{fill > 0 && <rect x={3} y={-4 - 88 * fill} width={54} height={88 * fill} rx={7} fill="#6fa6c2" opacity={0.9} />}
		<rect x={22} y={-110} width={16} height={14} rx={3} fill="#2f5d86" />
		<path d="M44 -92 q14 0 14 14 v20" fill="none" stroke="#c8dfe8" strokeWidth={5} />
	</g>
);
/** Forty jugs stacked four rows high (x 2.23 = the stack's left edge). Cue: they fill one after another, counted 1-40.
 *  Without cues: all full. `empty`: the stack before anyone fills it. */
const jugStack = (filled: (i: number) => number, count?: number) => (
	<g>
		{range(40).map((i) => {
			const row = Math.floor(i / 10), col = i % 10;
			return (
				<g key={i} transform={`translate(${col * 66} ${W(860) - row * 112})`}>
					<Jug fill={filled(i)} />
				</g>
			);
		})}
		{count != null && <Tag x={330} y={W(860) - 470} t={40} text={`JUGS FILLED  ${String(count).padStart(2, '0')}/40`} size={22} anchor="middle" />}
	</g>
);
/** Forty jugs stacked four high (x 2.23 = the stack's left edge). Cue: they fill one after another, counted to 40/40. No cues: all full. */
const Jugs: React.FC<DetailProps> = ({steps}) => {
	if (!steps.length) return jugStack(() => 1);
	const t = step(steps, 0);
	const k = t < 0 ? 0 : t / 2.2; // a jug every ~2 frames: the whole night compressed into the line
	return jugStack((i) => clamp(k - i), Math.min(40, Math.floor(clamp(k / 40.99, 0, 1) * 40)));
};
/** The forty jugs, empty, before anyone fills them. */
const JugsEmpty: React.FC<DetailProps> = () => jugStack(() => 0);

/** The big sluice tub (x 0.154). Cue: water rises to the brim. Without cues: full. */
const TubFill: React.FC<DetailProps> = ({frame, steps}) => {
	const level = steps.length ? prog(steps, 0, 90) : 1;
	const top = W(860) - 8 - (W(860) - W(716)) * level;
	return (
		<g>
			{level > 0 && <rect x={-204} y={top} width={408} height={W(860) - 8 - top} rx={8} fill="#7fb2c8" opacity={0.92} />}
			{level > 0 && <path d={`M-204 ${top} ${range(9).map((i) => `Q${-181 + i * 51} ${top + Math.sin(frame * 0.3 + i) * 3} ${-158 + i * 51} ${top}`).join(' ')}`} fill="none" stroke="#c4e2f0" strokeWidth={3} />}
			{steps.length > 0 && step(steps, 0) >= 0 && level < 1 && <rect x={-60} y={W(560)} width={10} height={top - W(560)} fill="#9fd0ea" opacity={0.85} />}
			{steps.length > 0 && step(steps, 0) >= 0 && <Tag x={0} y={W(620)} t={step(steps, 0)} text={`TUB ${Math.round(level * 30)} GAL`} size={18} anchor="middle" />}
		</g>
	);
};

/** Insert on the counter (x -3.708): 8 drops of unscented bleach into one gallon, counted; then a 30-minute wait; then safe.
 *  Cue 1: the bottle tips and drips 8 drops. Cue 2: the 30-minute timer. Cue 3: SAFE TO DRINK. */
const BleachDose: React.FC<DetailProps> = ({steps}) => {
	const tip = step(steps, 0), wait = step(steps, 1), safe = step(steps, 2);
	const tilt = tip < 0 ? 0 : tip < 12 ? tip / 12 : tip < 12 + 8 * 7 ? 1 : Math.max(0, 1 - (tip - 68) / 10);
	const drops = tip < 12 ? 0 : Math.min(8, Math.floor((tip - 12) / 7) + 1);
	const fall = tip < 12 ? -1 : ((tip - 12) % 7) / 7;
	const base = W(600);
	return (
		<g transform={`translate(0 ${base})`}>
			{/* one gallon jug, cap off */}
			<rect x={-50} y={-150} width={100} height={150} rx={14} fill="#c8dfe8" opacity={0.6} />
			<rect x={-46} y={-126} width={92} height={122} rx={10} fill="#6fa6c2" opacity={0.85} />
			<rect x={-14} y={-170} width={28} height={22} rx={4} fill="#c8dfe8" opacity={0.7} />
			<rect x={-40} y={-90} width={80} height={34} fill="#f2f0ea" />
			<text x={0} y={-66} textAnchor="middle" fill="#2f5d86" style={{font: `700 20px ${DIN}`, letterSpacing: 2}}>1 GAL</text>
			{/* each drop lands as a ring on the water */}
			{drops > 0 && fall >= 0 && drops <= 8 && tip < 12 + 8 * 7 && <circle cx={0} cy={-150 + fall * 26} r={4} fill="#eef6d8" />}
			{drops > 0 && tip < 12 + 8 * 7 + 6 && <ellipse cx={0} cy={-128} rx={6 + fall * 14} ry={2 + fall * 3} fill="none" stroke="#eef6d8" strokeWidth={2} opacity={1 - fall} />}
			{/* the bleach bottle, held by a white sleeve, tipping over the neck */}
			{tip >= 0 && tilt > 0 && (
				<g transform={`translate(34 -196) rotate(${-110 * tilt})`}>
					<path d="M-26 0 v-86 q0 -10 10 -14 l4 -12 h24 l4 12 q10 4 10 14 v86 Z" fill="#f2f2ee" />
					<rect x={-8} y={-124} width={16} height={12} rx={3} fill="#2f63b0" />
					<rect x={-22} y={-66} width={44} height={36} fill="#2f63b0" />
					<text x={0} y={-52} textAnchor="middle" fill="#fff" style={{font: `700 10px ${DIN}`}}>BLEACH</text>
					<text x={0} y={-38} textAnchor="middle" fill="#cfe0f6" style={{font: `700 8px ${DIN}`}}>UNSCENTED</text>
					<Arm x={0} y={-30} from={[60, 120]} />
				</g>
			)}
			{tip >= 12 && (
				<g transform="translate(-200 -150)">
					<text x={0} y={0} fill="#f4efe6" stroke="#0c0e10" strokeWidth={6} paintOrder="stroke" style={{font: `700 92px ${DIN}`}}>{drops}</text>
					<text x={0} y={30} fill="#f4efe6" stroke="#0c0e10" strokeWidth={4} paintOrder="stroke" style={{font: `400 18px ${MONO}`}}>DROPS / GALLON</text>
				</g>
			)}
			{wait >= 0 && (
				<g transform="translate(150 -110)">
					<circle r={44} fill="#1a1d20" stroke="#f4efe6" strokeWidth={4} />
					<path d={`M0 0 L0 -36 A36 36 0 ${prog(steps, 1, 50) > 0.5 ? 1 : 0} 1 ${36 * Math.sin(prog(steps, 1, 50) * Math.PI * 2 - 1e-4)} ${-36 * Math.cos(prog(steps, 1, 50) * Math.PI * 2 - 1e-4)} Z`} fill="#d0392b" opacity={0.85} />
					<text x={0} y={66} textAnchor="middle" fill="#f4efe6" stroke="#0c0e10" strokeWidth={4} paintOrder="stroke" style={{font: `400 18px ${MONO}`}}>
						{String(Math.round(prog(steps, 1, 50) * 30)).padStart(2, '0')}:00 / 30 MIN
					</text>
				</g>
			)}
			{safe >= 0 && <Tag x={-200} y={-240} t={safe} text="✓ SAFE TO DRINK" size={22} color="#9fe8b0" />}
		</g>
	);
};

// ================================================================ Corner shop

/** The till on the counter (x 4.2). Cue: the total rings up to $900.00; the receipt curls out. */
const Till: React.FC<DetailProps> = ({steps}) => {
	const u = steps.length ? prog(steps, 0, 40) : 1;
	return (
		<g>
			<rect x={-150} y={-250} width={300} height={250} fill="#6a5a48" />
			<rect x={-150} y={-262} width={300} height={16} fill="#8a7860" />
			<rect x={-70} y={-360} width={140} height={100} rx={6} fill="#2a2e30" />
			<rect x={-58} y={-350} width={116} height={40} rx={3} fill="#10161a" />
			<text x={52} y={-320} textAnchor="end" fill="#7fe8a8" style={{font: `700 24px ${MONO}`}}>${(900 * u).toFixed(2)}</text>
			{range(8).map((i) => (
				<rect key={i} x={-56 + (i % 4) * 29} y={-302 + Math.floor(i / 4) * 18} width={22} height={12} rx={2} fill="#4a5054" />
			))}
			{u > 0.9 && <path d={`M40 -360 q10 ${-30 * (u - 0.9) * 10} 30 -${40 * (u - 0.9) * 10}`} stroke="#f2f0ea" strokeWidth={14} fill="none" />}
			{u >= 1 && <Tag x={0} y={-390} t={40} text="$900 → $0 LEFT" size={18} anchor="middle" />}
		</g>
	);
};

/** The trolley (x 1.8), filling: cue 1 rice sacks, cue 2 oats, cue 3 peanut butter. Without cues: full. */
const CartFood: React.FC<DetailProps> = ({steps}) => {
	const has = (i: number) => (!steps.length ? 1 : clamp(step(steps, i) / 8));
	const drop = (i: number) => (1 - has(i)) * -80;
	return (
		<g transform="translate(0 -20)">
			{has(0) > 0 && (
				<g transform={`translate(0 ${drop(0)})`} opacity={has(0)}>
					{[-70, -10, 50].map((x) => (
						<g key={x}>
							<path d={`M${x - 26} -112 q-4 -60 6 -86 h44 q10 26 6 86 Z`} fill="#ece6d4" />
							<text x={x} y={-150} textAnchor="middle" fill="#c84a32" style={{font: `800 13px ${DIN}`}}>RICE</text>
						</g>
					))}
				</g>
			)}
			{has(1) > 0 && (
				<g transform={`translate(0 ${drop(1)})`} opacity={has(1)}>
					{[-90, -46, 0].map((x) => (
						<rect key={x} x={x} y={-250} width={40} height={56} fill="#d8b46a" />
					))}
					<text x={-46} y={-220} textAnchor="middle" fill="#5a3a1a" style={{font: `800 12px ${DIN}`}}>OATS</text>
				</g>
			)}
			{has(2) > 0 && (
				<g transform={`translate(0 ${drop(2)})`} opacity={has(2)}>
					{[20, 52, 84].map((x) => (
						<g key={x}>
							<rect x={x} y={-244} width={28} height={40} rx={6} fill="#a8682e" />
							<rect x={x} y={-250} width={28} height={10} rx={3} fill="#c84a32" />
						</g>
					))}
				</g>
			)}
			{/* the trolley itself, in front of the goods */}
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
			{[-60, 90].map((x) => (
				<circle key={x} cx={x} cy={4} r={16} fill="#1e1c20" stroke="#4a4850" strokeWidth={5} />
			))}
		</g>
	);
};

// ================================================================ East wing corridor (E16's call light: x 6.385)

/** A patient call light over a door. Cue 1: it starts buzzing (red, blinking). Cue 2: it goes dead. */
const CallLight: React.FC<DetailProps> = ({frame, steps}) => {
	const on = step(steps, 0) >= 0 && step(steps, 1) < 0;
	const lit = on && Math.floor(frame / 8) % 2 === 0;
	return (
		<g transform={`translate(0 ${W(236)})`}>
			<path d="M-20 0 a20 20 0 0 1 40 0 Z" fill={lit ? '#ff4a3a' : '#5a201c'} />
			{lit && <circle cx={0} cy={-6} r={70} fill="#ff4a3a" opacity={0.18} />}
			{lit && <path d="M-34 -30 l-10 -10 M34 -30 l10 -10 M0 -40 v-14" stroke="#ff8a7a" strokeWidth={4} strokeLinecap="round" />}
			{step(steps, 1) >= 0 && <Tag x={0} y={-60} t={step(steps, 1)} text="SILENT" size={16} anchor="middle" />}
		</g>
	);
};

/** The infected staff in the corridor, ~8 of them over 600 px. No cues: shuffling on the spot, facing every way.
 *  Cue 1: every head turns east (toward +x, the bell). Cue 2: they shuffle off east. Cue 3: they stop. */
const CROWD = range(8).map((i) => ({x: -300 + i * 82 + rand(i + 9) * 40, z: rand(i + 4), face: (rand(i + 1) > 0.5 ? 1 : -1) as 1 | -1, color: ['#6f6658', '#56656e', '#a066e0', '#7d6f52', '#4f8f8a', '#635670', '#6e524a', '#4f5f4a'][i]}));
/** About eight infected staff (x = the crowd's centre). Cue 1: heads turn east in a ripple. Cue 2: they shuffle east. Cue 3: they stop. */
const InfectedCrowd: React.FC<DetailProps> = ({frame, steps}) => {
	const turn = step(steps, 0), go = step(steps, 1), halt = step(steps, 2);
	const walked = go < 0 ? 0 : (halt >= 0 ? halt - (halt - go > 0 ? 0 : 0) : go) * 1.1; // px: a slow shuffle
	return (
		<g>
			{CROWD.map((c, i) => {
				const turned = turn >= i * 2; // heads turn in a ripple, not in unison
				const facing = turned ? 1 : c.face;
				const moving = go >= 0 && halt < 0;
				const pose = sample(moving ? 'walk' : 'idle', frame * 0.55 + i * 13);
				const jolt = turned && turn - i * 2 < 8 ? 1 - (turn - i * 2) / 8 : 0;
				return (
					<g key={i} transform={`translate(${c.x + walked * (0.8 + c.z * 0.4)} ${-6 - c.z * 16})`}>
						<Person
							cast={{id: `ward_z${i}`, name: '', hat: 'none', skin: 'zombie', color: c.color}}
							pose={{...pose, ls: 1.25 + c.z * 0.3, le: 0.2, rs: 1.15 + Math.sin(frame * 0.08 + i) * 0.1, re: 0.25, lean: 0.14 + c.z * 0.1, head: 0.15 * Math.sin(frame * 0.05 + i) - jolt * 0.3}}
							facing={facing}
							expression="neutral"
							scale={0.82 + c.z * 0.12}
						/>
					</g>
				);
			})}
		</g>
	);
};

/** The east-wing breaker panel (x -3.9). Cue: you throw the lever: clunk, its green lamps die. */
const Breaker: React.FC<DetailProps> = ({steps}) => {
	const t = step(steps, 0);
	const down = clamp(t / 4);
	return (
		<g transform={`translate(0 ${W(420)})`}>
			<rect x={-50} y={0} width={100} height={150} rx={4} fill="#5a6064" />
			<rect x={-42} y={8} width={84} height={24} fill="#e8e4d8" />
			<text x={0} y={25} textAnchor="middle" fill="#8a1e18" style={{font: `700 12px ${DIN}`}}>E WING · THEATRES</text>
			<rect x={-8} y={46} width={16} height={84} rx={4} fill="#2a2e30" />
			<rect x={-20} y={50 + down * 62} width={40} height={18} rx={4} fill="#c43b2e" />
			{[-30, 30].map((x) => (
				<circle key={x} cx={x} cy={64} r={6} fill={t >= 0 ? '#2a3a30' : '#5fe08a'} />
			))}
			{t >= 0 && <Rings x={0} y={80} t={t - 3} r={50} />}
		</g>
	);
};

// ================================================================ B1 basement (morgue doors x -1, cold room x 1.6, valve x 4.4)

/** Three diesel generators (x 6), rumbling, exhaust puffing. Cue: tagged with their fuel. */
const Generators: React.FC<DetailProps> = ({frame, steps}) => (
	<g>
		{step(steps, 0) >= 0 && <Tag x={0} y={-300} t={step(steps, 0)} text="3 GENERATORS · 30 DAYS FUEL" size={18} anchor="end" />}
		{[-120, 0, 120].map((x, i) => {
			const j = Math.sin(frame * 1.7 + i) * 1.2;
			return (
				<g key={i} transform={`translate(${x + j} 0)`}>
					<rect x={-55} y={-180} width={110} height={180} rx={6} fill="#8a9a72" />
					<circle cx={-30} cy={-166} r={6} fill="#7fe8a8" />
					<rect x={-55} y={-180} width={110} height={20} fill="#4a5640" />
					{range(6).map((k) => (
						<rect key={k} x={-44} y={-148 + k * 12} width={60} height={5} fill="#3e4836" />
					))}
					<circle cx={30} cy={-120} r={14} fill="#e8e4d8" />
					<line x1={30} y1={-120} x2={30 + 10 * Math.sin(1.2)} y2={-120 - 10 * Math.cos(1.2)} stroke="#c43b2e" strokeWidth={3} />
					<text x={0} y={-30} textAnchor="middle" fill="#e8e4d8" style={{font: `700 16px ${DIN}`, letterSpacing: 2}}>GEN {i + 1}</text>
					<rect x={-40} y={-260} width={14} height={80} fill="#3a3e40" />
					{range(3).map((k) => {
						const u = ((frame / 40 + k / 3 + i * 0.2) % 1);
						return <circle key={k} cx={-33 + u * 20} cy={-270 - u * 90} r={8 + u * 18} fill="#8a9094" opacity={0.35 * (1 - u)} />;
					})}
				</g>
			);
		})}
	</g>
);

/** The chain you fitted across the mortuary doors, padlocked. Thumps from inside every few seconds; each cue is a big one. */
const MorgueChain: React.FC<DetailProps> = ({frame, steps}) => {
	const hits = [...steps, ...range(8).map((k) => frame - (k * 70 + 20))];
	const hit = Math.max(0, ...hits.map((t) => (t >= 0 && t < 10 ? (steps.includes(t) ? 1 : 0.35) * (1 - t / 10) : 0)));
	return (
		<g transform={`translate(0 ${hit * -3})`}>
			<path d={`M-6 ${W(256)} L-6 ${W(856)}`} stroke="#1a1d1e" strokeWidth={4 + hit * 10} />
			<Chain a={[-70, W(520)]} b={[70, W(520)]} sag={40 + hit * -24} />
			<Chain a={[-70, W(548)]} b={[70, W(548)]} sag={50 + hit * -30} color="#8e8e86" />
			<rect x={-22} y={W(600)} width={44} height={44} rx={6} fill="#c7a640" />
			<path d={`M-12 ${W(600)} v-14 a12 12 0 0 1 24 0 v14`} fill="none" stroke="#b8bcbc" strokeWidth={6} />
			{hit > 0.5 && <Rings x={0} y={W(560)} t={4} r={120} color="#d8d0c0" />}
		</g>
	);
};

/** The morgue chain giving way. Cue 1: a link cracks (spark). Cue 2: it snaps, the halves fall, the doors burst open a gap. */
const MorgueSnap: React.FC<DetailProps> = ({frame, steps}) => {
	const crack = step(steps, 0), snap = step(steps, 1);
	const fall = clamp(snap / 10);
	const gap = snap < 0 ? 0 : clamp(snap / 8) * 60;
	return (
		<g>
			{gap > 0 && (
				<g>
					<rect x={-gap / 2} y={W(256)} width={gap} height={W(856) - W(256)} fill="#0a0b0c" />
					{range(4).map((i) => (
						<g key={i} transform={`translate(${(i % 2 ? 1 : -1) * gap * 0.3} ${W(420) + i * 70 + Math.sin(frame * 0.3 + i) * 6})`}>
							<rect x={-6} y={0} width={30} height={14} rx={7} fill="#8fa477" transform={`rotate(${i % 2 ? 160 : 20})`} />
						</g>
					))}
				</g>
			)}
			{snap < 0 ? (
				<>
					<Chain a={[-70, W(520)]} b={[70, W(520)]} sag={16 + (crack >= 0 ? 6 : 0)} />
					<Chain a={[-70, W(548)]} b={[70, W(548)]} sag={20} color="#8e8e86" />
					<rect x={-22} y={W(600)} width={44} height={44} rx={6} fill="#c7a640" />
				</>
			) : (
				<>
					<g transform={`translate(${-gap / 2} ${fall * (W(840) - W(520))}) rotate(${fall * 50} -70 0)`}>
						<Chain a={[-70, W(520)]} b={[-4, W(520) + 20]} sag={8} />
					</g>
					<g transform={`translate(${gap / 2} ${fall * (W(840) - W(520))}) rotate(${-fall * 50} 70 0)`}>
						<Chain a={[4, W(520) + 20]} b={[70, W(520)]} sag={8} />
					</g>
					<rect x={-22 + fall * 30} y={W(600) + fall * (W(850) - W(600))} width={44} height={44} rx={6} fill="#c7a640" transform={`rotate(${fall * 70} ${fall * 30} ${W(620)})`} />
				</>
			)}
			{crack >= 0 && crack < 10 && <circle cx={0} cy={W(530)} r={14 * (1 - crack / 10)} fill="#ffe8a0" />}
			{snap >= 0 && snap < 10 && <circle cx={0} cy={W(530)} r={30 * (1 - snap / 10)} fill="#ffe8a0" />}
		</g>
	);
};

/** The morgue doors forced open: a dark gap, grey hands through it, the chain on the floor. */
const MorgueOpen: React.FC<DetailProps> = ({frame}) => <MorgueSnap frame={frame} steps={[999, 999]} />;

/** The red manual valve wheel (x 4.4). Cue 1: you heave: it strains, groans, flakes rust. Cue 2: it turns. */
const ValveWheel: React.FC<DetailProps> = ({steps}) => {
	const strain = step(steps, 0), turn = step(steps, 1);
	const jig = strain >= 0 && turn < 0 ? Math.sin(strain * 1.9) * 3 : 0;
	const rot = turn < 0 ? jig : prog(steps, 1, 70) * 540;
	return (
		<g transform={`translate(0 ${W(540)})`}>
			<g transform={`rotate(${rot})`}>
				<circle r={74} fill="none" stroke="#b0302a" strokeWidth={16} />
				<path d="M-74 0 H74 M0 -74 V74" stroke="#b0302a" strokeWidth={12} />
				<circle r={16} fill="#4a1a16" />
				<rect x={-6} y={-82} width={12} height={16} fill="#e8d8c0" />
			</g>
			{strain >= 0 &&
				range(6).map((i) => {
					const u = ((strain + i * 6) % 30) / 30;
					return <rect key={i} x={-60 + rand(i) * 120 + u * 20} y={-40 + u * 300} width={5} height={4} fill="#8a3a20" opacity={1 - u} />;
				})}
			{turn >= 0 && <Tag x={90} y={-90} t={turn} text="FUEL VALVE: OPEN" size={16} />}
		</g>
	);
};

/** On the stairs (x -5.6): a dead call button wired to a lantern battery. Cue 1: wires stripped. Cue 2: wired on (spark).
 *  Cue 3: the button pressed: its lamp lights, it buzzes. */
const BellRig: React.FC<DetailProps> = ({frame, steps}) => {
	const strip = step(steps, 0), wire = step(steps, 1), press = step(steps, 2);
	const joined = wire >= 6;
	return (
		<g transform="translate(0 -6)">
			{/* lit by your phone torch, propped on the step */}
			<ellipse cx={0} cy={-30} rx={190} ry={110} fill="#3a3f44" opacity={0.55} />
			<ellipse cx={0} cy={-30} rx={130} ry={80} fill="#4a5056" opacity={0.6} />
			{/* lantern battery */}
			<rect x={-110} y={-64} width={70} height={64} rx={6} fill="#2f63b0" />
			<rect x={-104} y={-44} width={58} height={20} fill="#e8e4d8" />
			<text x={-75} y={-29} textAnchor="middle" fill="#2f63b0" style={{font: `700 12px ${DIN}`}}>6V</text>
			{[-96, -56].map((x, i) => (
				<rect key={x} x={x - 4} y={-76} width={8} height={12} fill={i ? '#c43b2e' : '#2a2a2a'} />
			))}
			{/* call button box */}
			<rect x={30} y={-56} width={64} height={56} rx={8} fill="#e8e4d8" />
			<circle cx={62} cy={-28} r={14 - (press >= 0 && press < 8 ? 3 : 0)} fill="#c43b2e" />
			{press >= 0 && <circle cx={62} cy={-28} r={22} fill="#ff5a4a" opacity={Math.floor(frame / 6) % 2 ? 0.45 : 0.15} />}
			{/* wires */}
			<path d={`M30 -40 C0 -60 -20 -100 -56 ${joined ? -76 : -92}`} fill="none" stroke="#c43b2e" strokeWidth={5} />
			<path d={`M30 -16 C-10 -10 -60 -110 -96 ${joined ? -76 : -96}`} fill="none" stroke="#2a2a2a" strokeWidth={5} />
			{strip >= 0 && !joined && (
				<g fill="#d8923a">
					<rect x={-62} y={-98} width={10} height={6} />
					<rect x={-102} y={-102} width={10} height={6} />
				</g>
			)}
			{wire >= 0 && wire < 10 && <circle cx={-56} cy={-80} r={12 * (1 - wire / 10)} fill="#ffe8a0" />}
			{press >= 0 && <Rings x={62} y={-28} t={press % 16} r={50} color="#ff8a7a" />}
			{press >= 0 && <Tag x={110} y={-80} t={press} text="DEAD BELL · LIVE AGAIN" size={14} />}
		</g>
	);
};

/** Frost on the cold-room glass (x 1.6). Cue: it creeps in from the edges and thickens. Without cues: thick. */
const FrostGlass: React.FC<DetailProps> = ({steps}) => {
	const u = steps.length ? prog(steps, 0, 60) : 1;
	return (
		<g>
			{range(26).map((i) => {
				const edge = i % 4;
				const x = edge === 0 ? -150 : edge === 1 ? 150 : -150 + rand(i) * 300;
				const y = edge === 2 ? W(310) : edge === 3 ? W(550) : W(310) + rand(i + 3) * 240;
				const len = 30 + rand(i + 7) * 70;
				const a = Math.atan2(W(430) - y, -x);
				return (
					<path key={i} d={`M${x} ${y} l${Math.cos(a) * len * u} ${Math.sin(a) * len * u} M${x + Math.cos(a) * len * u * 0.5} ${y + Math.sin(a) * len * u * 0.5} l${Math.cos(a + 0.7) * 16 * u} ${Math.sin(a + 0.7) * 16 * u}`} stroke="#f4fbff" strokeWidth={3} opacity={0.75} />
				);
			})}
			<rect x={-156} y={W(304)} width={312} height={252} fill="#eef6fb" opacity={0.25 * u} />
		</g>
	);
};

/** In front of whoever stands behind the cold-room window (x 1.6): the wall below and beside it, and frosted glass
 *  over them, wiped clear where a palm pressed. Cue: the palm wipe (a clear patch opens at face height). */
const ColdPane: React.FC<DetailProps> = ({steps}) => {
	const wipe = steps.length ? prog(steps, 0, 14) : 1;
	return (
		<g>
			<mask id="coldWipe" maskUnits="userSpaceOnUse" x={-200} y={W(280)} width={400} height={320}>
				<rect x={-200} y={W(280)} width={400} height={320} fill="#fff" />
				<ellipse cx={0} cy={W(420)} rx={70 * wipe} ry={62 * wipe} fill="#000" />
			</mask>
			<rect x={-156} y={W(304)} width={312} height={252} fill="#cfe4ef" opacity={0.82} mask="url(#coldWipe)" />
			<rect x={-170} y={W(290)} width={14} height={280} fill="#3e4446" />
			<rect x={156} y={W(290)} width={14} height={280} fill="#3e4446" />
			<rect x={-170} y={W(556)} width={340} height={14} fill="#3e4446" />
			<rect x={-190} y={W(570)} width={380} height={W(860) - W(570)} fill="#55595b" />
			<rect x={-190} y={W(860)} width={380} height={60} fill="#3a3d3f" />
			{steps.length > 0 && step(steps, 0) >= 0 && <path d={`M-30 ${W(470)} q-6 -40 6 -50 M-10 ${W(462)} v-56 M10 ${W(462)} v-52`} stroke="#f4fbff" strokeWidth={4} opacity={0.6} />}
		</g>
	);
};

/** The cold-room doorway (x 3.4): frame and the cold-lit room inside. Its leaf is `cold_door_leaf`. */
const ColdDoor: React.FC<DetailProps> = () => (
	<g>
		<rect x={-76} y={W(330)} width={152} height={W(860) - W(330)} fill="#3e4446" />
		<rect x={-66} y={W(340)} width={132} height={W(860) - W(340)} fill="#b9d6e6" />
		<text x={0} y={W(322)} textAnchor="middle" fill="#cfd6d8" style={{font: `700 16px ${DIN}`, letterSpacing: 3}}>COLD RM 2</text>
	</g>
);
/** The cold-room door's steel leaf, in front of whoever stands in the doorway. No cues: open. Cue: pulled shut, slam. */
const ColdDoorLeaf: React.FC<DetailProps> = ({steps}) => {
	const t = steps.length ? step(steps, 0) : -1;
	const shut = t < 0 ? 0 : clamp(t / 12) ** 2;
	return (
		<g>
			<rect x={-66} y={W(340)} width={132 * (0.1 + 0.9 * shut)} height={W(860) - W(340)} fill="#8e979a" />
			{shut > 0.9 && <rect x={36} y={W(560)} width={18} height={40} rx={4} fill="#4a5054" />}
			{t >= 12 && <Rings x={0} y={W(600)} t={t - 12} r={140} />}
		</g>
	);
};

// ================================================================ Roof and the helicopter

/** Rotor downwash across the roof. Cue: it hits: streaks and grit blowing left. */
const RotorWind: React.FC<DetailProps> = ({frame, steps}) => {
	const t = step(steps, 0);
	if (t < 0) return null;
	const a = clamp(t / 8);
	return (
		<g opacity={a}>
			{range(26).map((i) => {
				const u = ((frame * (0.02 + rand(i) * 0.02) + rand(i + 5)) % 1);
				const x = 900 - u * 1900, y = -60 - rand(i + 2) * 700;
				return <line key={i} x1={x} y1={y} x2={x + 120 + rand(i) * 80} y2={y + 8} stroke="#dfe6f0" strokeWidth={2 + rand(i + 3) * 2} opacity={0.35} />;
			})}
			{range(20).map((i) => {
				const u = ((frame * 0.03 + rand(i + 9)) % 1);
				return <circle key={`g${i}`} cx={700 - u * 1500} cy={-10 - rand(i) * 60 - Math.sin(u * 6) * 20} r={3} fill="#b8b0a0" opacity={0.6} />;
			})}
		</g>
	);
};

/** Inside the helicopter cabin (x 0), the side door open on the night. Cue: lift-off: the roof drops away below.
 *  Without cues: already up, St. Aldric's far below, every window blinking red with the bells. */
const HeliCabin: React.FC<DetailProps> = ({frame, steps}) => {
	const t = steps.length ? step(steps, 0) : 999;
	const up = t < 0 ? 0 : clamp(t / 90) ** 1.4;
	const sway = Math.sin(frame * 0.05) * 1.2;
	return (
		<g transform={`rotate(${sway * up} 0 -300)`}>
			<rect x={-1300} y={-1700} width={2600} height={1800} fill="#2c3340" />
			{/* the open door: the outside */}
			<g>
				<clipPath id="heliDoor">
					<rect x={-560} y={-760} width={720} height={640} rx={30} />
				</clipPath>
				<g clipPath="url(#heliDoor)">
					<rect x={-560} y={-760} width={720} height={640} fill="#141c2e" />
					<g transform={`translate(0 ${up * 520})`}>
						{/* the roof we left: railing, helipad ring, stair hut */}
						<rect x={-600} y={-230} width={800} height={200} fill="#3a3e44" />
						<rect x={-600} y={-270} width={800} height={8} fill="#8a8e92" />
						<ellipse cx={-180} cy={-160} rx={300} ry={28} fill="none" stroke="#d8c45a" strokeWidth={6} />
						<rect x={60} y={-380} width={120} height={150} fill="#4a4e54" />
					</g>
					{/* the hospital far below once we're up: windows blinking red with the bells */}
					<g transform={`translate(0 ${(1 - up) * 500})`} opacity={up}>
						<rect x={-420} y={-330} width={460} height={260} fill="#1e2430" />
						{range(48).map((i) => (
							<rect key={i} x={-400 + (i % 12) * 36} y={-310 + Math.floor(i / 12) * 56} width={18} height={20} fill={Math.floor((frame + i * 7) / 9) % 3 === 0 ? '#ff4a3a' : '#3a2a2e'} />
						))}
						<text x={-190} y={-350} textAnchor="middle" fill="#f1eee6" style={{font: `400 16px ${MONO}`, letterSpacing: 3}}>ST. ALDRIC'S</text>
					</g>
				</g>
				<rect x={-560} y={-760} width={720} height={640} rx={30} fill="none" stroke="#1a1f28" strokeWidth={22} />
			</g>
			{/* cabin details: grab rail, seat belts, a red cabin lamp */}
			<rect x={200} y={-700} width={440} height={12} rx={6} fill="#5a6070" />
			<circle cx={480} cy={-820} r={10} fill="#ff3a2a" />
			<circle cx={480} cy={-820} r={60} fill="#ff3a2a" opacity={0.12} />
			<rect x={-1300} y={-20} width={2600} height={160} fill="#1d222c" />
			{t >= 0 && t < 120 && <Tag x={-540} y={-790} t={t - 10} text="LIFT-OFF · 2:34" size={18} />}
		</g>
	);
};

// ================================================================ Held items (origin = the hand, upright)

/** Master keys on a steel ring, swinging. */
const Keys: React.FC<DetailProps> = ({frame}) => {
	const sw = Math.sin(frame * 0.18) * 10;
	return (
		<g transform={`rotate(${sw})`}>
			<circle cx={0} cy={8} r={12} fill="none" stroke="#c8ccc8" strokeWidth={4} />
			{range(6).map((i) => (
				<g key={i} transform={`translate(0 16) rotate(${-40 + i * 16})`}>
					<rect x={-3} y={0} width={6} height={30 + (i % 3) * 4} rx={2} fill={i === 2 ? '#c43b2e' : '#cbb46a'} />
					<rect x={-3} y={22 + (i % 3) * 4} width={10} height={4} fill={i === 2 ? '#c43b2e' : '#cbb46a'} />
				</g>
			))}
		</g>
	);
};
/** Held: your phone, screen lit. */
const Phone: React.FC<DetailProps> = () => (
	<g transform="rotate(-8)">
		<rect x={-11} y={-44} width={22} height={44} rx={4} fill="#141618" />
		<rect x={-9} y={-41} width={18} height={36} rx={2} fill="#bcd4e6" />
	</g>
);
/** Held: a biro, for the logbook. */
const Pen: React.FC<DetailProps> = () => <line x1={-6} y1={12} x2={14} y2={-30} stroke="#2f3a8a" strokeWidth={5} strokeLinecap="round" />;
/** Held: a pneumatic-tube capsule, red cap, note inside. */
const HeldCapsule: React.FC<DetailProps> = () => (
	<g transform="translate(0 -14) rotate(-70) scale(0.75)">
		<Capsule />
	</g>
);
/** Held: the tube note in block capitals, frost glittering on its edges. */
const FrostNote: React.FC<DetailProps> = ({frame}) => (
	<g transform="translate(6 -80)">
		<rect x={-30} y={0} width={60} height={74} fill="#f2ecd8" />
		{range(4).map((i) => (
			<rect key={i} x={-22} y={12 + i * 13} width={i % 2 ? 30 : 42} height={5} fill="#2a2a2e" />
		))}
		{range(10).map((i) => (
			<path key={`f${i}`} d={`M${-30 + rand(i) * 60} ${i % 2 ? 0 : 74} l${(rand(i + 3) - 0.5) * 16} ${(i % 2 ? 1 : -1) * (8 + rand(i + 5) * 10)}`} stroke="#ffffff" strokeWidth={3} opacity={0.6 + 0.3 * Math.sin(frame * 0.2 + i)} />
		))}
	</g>
);
/** Held: the orange jelly cup, lid peeled. */
const JellyCup: React.FC<DetailProps> = () => (
	<g transform="translate(0 -24)">
		<path d="M-12 0 h24 l-3 22 h-18 Z" fill="#e8862a" />
		<rect x={-13} y={-3} width={26} height={4} fill="#f2f2ec" />
	</g>
);
/** Held: a handheld radio, the broadcast pulsing from its speaker. */
const Radio: React.FC<DetailProps> = ({frame}) => (
	<g transform="translate(0 -30)">
		<rect x={-12} y={-20} width={24} height={50} rx={4} fill="#2a2e30" />
		<rect x={4} y={-46} width={4} height={28} fill="#2a2e30" />
		<rect x={-8} y={-12} width={16} height={10} fill="#7fe8a8" />
		{range(3).map((i) => {
			const u = ((frame / 18 + i / 3) % 1);
			return <path key={i} d={`M${18 + u * 20} ${-10 - u * 6} q${10 + u * 12} ${20 + u * 6} 0 ${40 + u * 12}`} fill="none" stroke="#f4efe6" strokeWidth={2.5} opacity={0.6 * (1 - u)} />;
		})}
	</g>
);
/** Held: Theo's IV bag, its line trailing. */
const IvBag: React.FC<DetailProps> = () => (
	<g transform="translate(0 -40)">
		<path d="M-20 -26 h40 v46 q0 12 -20 12 q-20 0 -20 -12 Z" fill="#d9ecf2" opacity={0.95} />
		<rect x={-14} y={-14} width={28} height={16} fill="#f2f2ec" />
		<path d="M0 32 q-10 40 6 70" fill="none" stroke="#c8dde4" strokeWidth={3} />
	</g>
);
const Battery: React.FC<DetailProps> = () => (
	<g transform="translate(0 6)">
		<rect x={-22} y={0} width={44} height={40} rx={4} fill="#2f63b0" />
		<rect x={-16} y={-6} width={6} height={6} fill="#2a2a2a" />
		<rect x={10} y={-6} width={6} height={6} fill="#c43b2e" />
	</g>
);
/** Along the forearm (rotate(-arm) points +y down the forearm to the hand). */
const Watch: React.FC<DetailProps> = ({arm = 0}) => (
	<g transform={`rotate(${(-arm * 180) / Math.PI})`}>
		<rect x={-16} y={-30} width={32} height={10} fill="#2a2024" />
		<rect x={-9} y={-34} width={18} height={18} rx={4} fill="#e8e4d8" stroke="#2a2024" strokeWidth={2} />
	</g>
);
/** Worn on the forearm (held): Vale's bandage, a bloom of blood through it. */
const Bandage: React.FC<DetailProps> = ({arm = 0}) => (
	<g transform={`rotate(${(-arm * 180) / Math.PI})`}>
		<rect x={-17} y={-66} width={34} height={44} rx={5} fill="#f2f0ea" />
		<path d="M-17 -54 l34 -6 M-17 -40 l34 -6" stroke="#c8c4b8" strokeWidth={2} />
		<ellipse cx={4} cy={-46} rx={6} ry={4} fill="#b8564a" opacity={0.7} />
	</g>
);
/** Held: a full water jug by its handle. */
const WaterJug: React.FC<DetailProps> = () => (
	<g transform="translate(-30 96)">
		<Jug fill={0.9} s={0.9} />
	</g>
);
/** Held: a sack of rice. */
const RiceSack: React.FC<DetailProps> = () => (
	<g transform="translate(0 -6)">
		<path d="M-26 70 q-6 -50 4 -76 h44 q10 26 4 76 Z" fill="#ece6d4" />
		<text x={0} y={36} textAnchor="middle" fill="#c84a32" style={{font: `800 13px ${DIN}`}}>RICE</text>
	</g>
);

// ================================================================ the catalogue (ids used by episode.json)

export const DETAILS: Record<string, DetailDef> = {
	...WARD,
	// porters' lodge
	desk_phone: {unlit: true, draw: DeskPhone, focus: {y: GROUND - 580, zoom: 3.4}},
	capsule_arrive: {draw: CapsuleArrive, focus: {y: GROUND - 420, zoom: 2.6}},
	tube_display: {unlit: true, draw: TubeDisplay, focus: {y: GROUND - 260, zoom: 4}},
	badge_open: {draw: BadgeOpen, focus: {y: GROUND - 520, zoom: 3.2}},
	desk_radio: {draw: DeskRadio, focus: {x: 30, y: GROUND - 600, zoom: 3.4}},
	cctv_cycle: {draw: CctvCycle},
	cctv_porter: {unlit: true, draw: CctvPorter, focus: {y: GROUND - 346, zoom: 5.4}},
	cctv_nurse: {unlit: true, draw: CctvNurse, focus: {y: GROUND - 346, zoom: 5.4}},
	cctv_crowd: {unlit: true, draw: CctvCrowd, focus: {y: GROUND - 346, zoom: 5.4}},
	cctv_wings: {draw: CctvWings, focus: {x: 90, y: GROUND - 346, zoom: 1.6}},
	fuel_gauge: {unlit: true, draw: FuelGauge, focus: {y: GROUND - 496, zoom: 5}},
	call_panel: {unlit: true, draw: CallPanel, focus: {y: GROUND - 580, zoom: 3.8}},
	// ambulance bay
	ambulance: {draw: Ambulance},
	stretcher: {draw: Stretcher, focus: {x: -30, y: 100, zoom: 4.2}},
	// sluice room
	tap_drip: {draw: TapDrip, focus: {y: GROUND - 560, zoom: 4}},
	jugs: {draw: Jugs},
	jugs_empty: {draw: JugsEmpty},
	tub_fill: {draw: TubFill},
	bleach_dose: {draw: BleachDose, focus: {y: GROUND - 470, zoom: 2.7}},
	// corner shop
	till: {draw: Till},
	cart_food: {draw: CartFood},
	// corridor
	call_light: {draw: CallLight},
	infected_crowd: {draw: InfectedCrowd},
	breaker: {draw: Breaker, focus: {y: GROUND - 500, zoom: 3.4}},
	// basement
	generators: {draw: Generators},
	morgue_chain: {draw: MorgueChain},
	morgue_snap: {draw: MorgueSnap},
	morgue_open: {draw: MorgueOpen},
	valve_wheel: {draw: ValveWheel},
	bell_rig: {unlit: true, draw: BellRig, focus: {y: 60, zoom: 4.2}},
	frost_glass: {draw: FrostGlass},
	cold_pane: {draw: ColdPane, front: true},
	cold_door: {draw: ColdDoor},
	cold_door_leaf: {draw: ColdDoorLeaf, front: true},
	// roof
	rotor_wind: {draw: RotorWind, front: true},
	heli_cabin: {draw: HeliCabin},
	// in the hand
	keys: {draw: Keys},
	phone: {draw: Phone},
	pen: {draw: Pen},
	capsule: {draw: HeldCapsule},
	frost_note: {draw: FrostNote},
	jelly_cup: {draw: JellyCup},
	radio: {draw: Radio},
	iv_bag: {draw: IvBag},
	battery: {draw: Battery},
	watch: {draw: Watch},
	bandage: {draw: Bandage},
	water_jug: {draw: WaterJug},
	rice_sack: {draw: RiceSack},
};
