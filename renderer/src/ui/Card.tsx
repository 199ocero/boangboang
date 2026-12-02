// Full-screen cards in the show's "field log" look: black with film grain, viewfinder corners, mono labels,
// condensed headlines, one emergency-red accent. Survival footage, not a storybook.
import React from 'react';
import {AbsoluteFill, Audio, Freeze, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {KEYS} from '../theme/sfx';
import {Grain} from './Grain';
import type {Card} from '../schema';

const MONO = '"PT Mono", "Andale Mono", Menlo, monospace';
const HEAD = '"DIN Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif';
const SANS = '"Avenir Next", "Helvetica Neue", Arial, sans-serif';
const BONE = '#ece8de';
const DIM = '#8b8f94';
const RED = '#d0392b';
const ease = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: (t) => 1 - (1 - t) ** 3});

/** Shorts (9:16): the app draws its own bar on top and title/buttons at the bottom, so cards keep inside a safe area. */
const useTall = () => {
	const {width, height} = useVideoConfig();
	return height > width;
};

const Corner: React.FC<{x: 'left' | 'right'; y: 'top' | 'bottom'; tall: boolean}> = ({x, y, tall}) => (
	<div style={{position: 'absolute', [x]: 70, [y]: tall ? (y === 'top' ? 220 : 440) : 70, width: 46, height: 46, [`border${y === 'top' ? 'Top' : 'Bottom'}`]: `2px solid ${DIM}`, [`border${x === 'left' ? 'Left' : 'Right'}`]: `2px solid ${DIM}`, opacity: 0.6}} />
);

const Frame: React.FC<{children: React.ReactNode}> = ({children}) => {
	const f = useCurrentFrame();
	const tall = useTall();
	const tc = `${String(Math.floor(f / 1800)).padStart(2, '0')}:${String(Math.floor(f / 30) % 60).padStart(2, '0')}:${String(f % 30).padStart(2, '0')}`;
	return (
		<AbsoluteFill style={{background: '#0b0c0d'}}>
			{children}
			<Grain amount={0.09} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0) 50%, rgba(0,0,0,0.7) 100%)'}} />
			<Corner x="left" y="top" tall={tall} />
			<Corner x="right" y="top" tall={tall} />
			<Corner x="left" y="bottom" tall={tall} />
			<Corner x="right" y="bottom" tall={tall} />
			<div style={{position: 'absolute', right: 130, top: tall ? 234 : 84, font: `400 22px ${MONO}`, color: DIM, letterSpacing: 3, display: 'flex', alignItems: 'center', gap: 12}}>
				<span style={{width: 12, height: 12, borderRadius: 6, background: RED, opacity: Math.floor(f / 15) % 2 ? 0.25 : 1}} />
				{tc}
			</div>
		</AbsoluteFill>
	);
};

const Label: React.FC<{text: string; f: number}> = ({text, f}) => (
	<div style={{display: 'flex', alignItems: 'center', gap: 18, font: `400 28px ${MONO}`, letterSpacing: 6, color: DIM, opacity: ease(f, 0, 8)}}>
		<span style={{width: 14, height: 14, background: RED}} />
		{text.toUpperCase()}
	</div>
);

/** Counts a numeric heading up ("$900", "70 gal", "1,200"); anything else is shown as is. */
function countUp(heading: string, t: number) {
	const m = heading.match(/^(\D*?)(\d[\d,]*(?:\.\d+)?)(.*)$/);
	if (!m) return heading;
	const target = parseFloat(m[2].replace(/,/g, ''));
	const dec = m[2].split('.')[1]?.length ?? 0;
	const v = (target * t).toFixed(dec);
	return m[1] + (m[2].includes(',') ? Number(v).toLocaleString('en-US', {minimumFractionDigits: dec}) : v) + m[3];
}

export const CardView: React.FC<{card: Card}> = ({card}) => {
	const f = useCurrentFrame();
	const tall = useTall();
	if (card.style === 'note') {
		// a transcript: the line types out like an intercepted message
		const shown = Math.min(card.heading.length, Math.floor(Math.max(0, f - 6) * 1.3));
		const done = shown >= card.heading.length;
		return (
			<Frame>
				<AbsoluteFill style={{justifyContent: 'center', padding: tall ? '0 90px' : '0 260px'}}>
					<div style={{borderLeft: `6px solid ${RED}`, paddingLeft: 48}}>
						<div style={{display: 'flex', alignItems: 'center', gap: 22}}>
							<Label text={card.kicker} f={f} />
							<div style={{display: 'flex', gap: 5, alignItems: 'center', height: 30}}>
								{[0, 1, 2, 3, 4, 5].map((i) => (
									<span key={i} style={{width: 5, background: DIM, height: 6 + 22 * Math.abs(Math.sin(f * 0.35 + i * 1.3)) * (done ? 0.3 : 1)}} />
								))}
							</div>
						</div>
						<div style={{font: `600 ${tall ? 76 : 84}px ${SANS}`, color: BONE, margin: '26px 0 22px', lineHeight: 1.1, minHeight: tall ? 3 * 84 : 92}}>
							{card.heading.slice(0, shown)}
							<span style={{color: RED, opacity: !done || Math.floor(f / 12) % 2 ? 1 : 0}}>▍</span>
						</div>
						{card.body && <div style={{font: `400 30px ${MONO}`, color: DIM, opacity: done ? ease(f, 6 + card.heading.length / 1.3, 18 + card.heading.length / 1.3) : 0}}>{card.body}</div>}
					</div>
				</AbsoluteFill>
			</Frame>
		);
	}
	const reveal = ease(f, 4, 20);
	const stat = card.style === 'stat';
	return (
		<Frame>
			<AbsoluteFill style={{justifyContent: 'center', paddingLeft: tall ? 90 : 200, paddingRight: tall ? 90 : 0}}>
				<Label text={card.kicker} f={f} />
				<div style={{font: `700 ${stat ? (tall ? 210 : 300) : tall ? 150 : 176}px ${HEAD}`, color: BONE, textTransform: 'uppercase', letterSpacing: 2, lineHeight: 0.92, margin: '30px 0 10px', clipPath: `inset(-20px ${100 - reveal * 100}% -20px 0)`, transform: `translateY(${(1 - reveal) * 14}px)`}}>
					{stat ? countUp(card.heading, ease(f, 4, 30)) : card.heading}
				</div>
				<div style={{height: 2, width: (tall ? 420 : 560) * ease(f, 12, 30), background: BONE, opacity: 0.45, margin: '18px 0 24px'}} />
				{card.body && <div style={{font: `400 30px ${MONO}`, color: DIM, letterSpacing: 2, opacity: ease(f, 20, 32)}}>{card.body}</div>}
			</AbsoluteFill>
		</Frame>
	);
};

export const CHAPTER_FRAMES = 90;
/**
 * Chapter opening, survival-horror style: no slam, no giant title. Out of black, the chapter's first shot frozen,
 * dark and cold, creeping in; a small found-footage log types itself (REC, chapter, then the title), one key sound
 * per letter; the signal flickers and tears; then it cuts into the scene.
 */
export const ChapterIntro: React.FC<{n: number; of: number; title: string; bg?: React.ReactNode}> = ({n, of, title, bg}) => {
	const f = useCurrentFrame();
	const end = CHAPTER_FRAMES;
	const label = `CH ${String(n).padStart(2, '0')}/${String(of).padStart(2, '0')}`;
	const name = title.toUpperCase();
	const L0 = 14, LK = 1.5; // the log line types fast
	const T0 = L0 + Math.ceil(label.length * LK) + 8, TK = 2.2; // the title slower, a key at a time
	const shown = (text: string, at: number, k: number) => text.slice(0, Math.max(0, Math.floor((f - at) / k)));
	const done = T0 + Math.ceil(name.length * TK);
	const rnd = (i: number) => {
		const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
		return v - Math.floor(v);
	};
	// a bad signal: rare 1-2 frame dips and a tear line that crawls down the frame
	const dip = rnd(Math.floor(f / 2)) > 0.86 ? 0.55 : 1;
	const tear = rnd(Math.floor(f / 3) + 7) > 0.8 ? 280 + rnd(f) * 600 : -1;
	const fadeIn = interpolate(f, [0, 18], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const textOut = f < end - 10 ? 1 : 0; // the log cuts out
	const clear = interpolate(f, [end - 10, end], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const cursor = f < done || Math.floor(f / 8) % 2 === 0;
	const keys = [...[...label].map((c, i) => ({c, at: L0 + Math.round(i * LK), v: 0.28})), ...[...name].map((c, i) => ({c, at: T0 + Math.round(i * TK), v: 0.42}))];
	return (
		<AbsoluteFill style={{background: '#050607'}}>
			{bg && (
				<AbsoluteFill style={{opacity: fadeIn * dip, filter: `blur(${6 * clear}px) brightness(${1 - 0.5 * clear}) saturate(${1 - 0.6 * clear}) contrast(1.1)`, transform: `scale(${1.04 + 0.05 * (f / end)})`}}>
					<Freeze frame={0}>{bg}</Freeze>
				</AbsoluteFill>
			)}
			{/* cold cast + heavy vignette: a dead camera in a dark building */}
			<AbsoluteFill style={{background: '#4a6a80', mixBlendMode: 'multiply', opacity: 0.35 * clear}} />
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 70% 65% at 50% 50%, rgba(0,0,0,0) 30%, rgba(0,0,0,0.85) 100%)', opacity: clear}} />
			{tear >= 0 && clear > 0 && <div style={{position: 'absolute', left: 0, right: 0, top: tear, height: 6 + rnd(f + 3) * 14, background: 'rgba(220,230,235,0.12)', transform: `translateX(${(rnd(f + 9) - 0.5) * 60}px)`}} />}
			<Grain amount={0.14 * clear} />
			<div style={{position: 'absolute', left: 150, bottom: 190, opacity: textOut, font: `400 26px ${MONO}`, letterSpacing: 5, color: '#9aa0a4'}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 14}}>
					<span style={{width: 13, height: 13, borderRadius: 7, background: RED, opacity: Math.floor(f / 12) % 2 ? 1 : 0.25}} />
					<span>REC</span>
					<span style={{opacity: 0.5}}>·</span>
					<span>{shown(label, L0, LK)}</span>
				</div>
				<div style={{marginTop: 22, font: `400 62px ${MONO}`, letterSpacing: 8, color: BONE, textShadow: '0 0 18px rgba(0,0,0,0.9)', minHeight: 70}}>
					{shown(name, T0, TK)}
					<span style={{color: RED, opacity: f >= T0 - 4 && cursor ? 1 : 0}}>▍</span>
				</div>
			</div>
			{keys.map(({c, at, v}, i) =>
				c === ' ' ? null : (
					<Sequence key={i} from={at} layout="none">
						<Audio src={KEYS[i % KEYS.length]} volume={v} />
					</Sequence>
				),
			)}
		</AbsoluteFill>
	);
};
