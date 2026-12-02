// Motion graphics over a shot: where we are (lower-third when the location changes) and when it is
// (a time / day chip the moment the narrator says it). Typed in mono with soft key ticks, like the cards.
import React from 'react';
import {Audio, Sequence, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {KEYS} from '../theme/sfx';
import {wordsOf} from '../timeline';

const MONO = '"PT Mono", "Andale Mono", Menlo, monospace';
const RED = '#d0392b';
const fade = (f: number, a: number, b: number, c: number, d: number) => interpolate(f, [a, b, c, d], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

const Typed: React.FC<{text: string; at: number; f: number}> = ({text, at, f}) => <>{text.slice(0, Math.max(0, Math.floor((f - at) * 1.4)))}</>;

/** Soft key ticks under a typed label (every other character, quiet). */
const Ticks: React.FC<{text: string; at: number}> = ({text, at}) => (
	<>
		{[...text].map((c, i) =>
			c !== ' ' && i % 2 === 0 ? (
				<Sequence key={i} from={at + Math.round(i / 1.4)} layout="none">
					<Audio src={KEYS[i % KEYS.length]} volume={0.16} />
				</Sequence>
			) : null,
		)}
	</>
);

const TIME = /(\d{1,2}:\d{2})(?:\s*(a\.?m\.?|p\.?m\.?))?|\bday\s+(\d+|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty[- ]?\w*|thirty)\b/i;

export const Graphics: React.FC<{narration: string; words: number[]; location?: string}> = ({narration, words, location}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const tall = height > width; // Shorts: below the app's top bar, chip under the label instead of beside it
	const m = narration.match(TIME);
	let chip: {text: string; at: number} | null = null;
	if (m) {
		// the word the match starts in, so the chip lands when the narrator says it
		const before = wordsOf(narration.slice(0, m.index)).length - (/\S$/.test(narration.slice(0, m.index)) ? 1 : 0);
		const at = words[Math.min(Math.max(before, 0), words.length - 1)] ?? 0;
		const text = m[1] ? `${m[1].padStart(5, '0')}${m[2] ? ' ' + m[2].replace(/\./g, '').toUpperCase() : ''}` : `DAY ${m[3].toUpperCase()}`;
		chip = {text, at};
	}
	return (
		<>
			{location && (
				<div style={{position: 'absolute', left: tall ? 70 : 110, top: tall ? 240 : 92, opacity: fade(f, 4, 8, 96, 108), font: `400 26px ${MONO}`, letterSpacing: 5, color: '#e6e2d8', textShadow: '0 2px 8px rgba(0,0,0,0.8)'}}>
					<div style={{display: 'flex', alignItems: 'center', gap: 16}}>
						<span style={{width: 12, height: 12, background: RED}} />
						<Typed text={location.toUpperCase()} at={6} f={f} />
					</div>
					<div style={{height: 2, marginTop: 12, background: '#e6e2d8', opacity: 0.4, width: interpolate(f, [10, 30], [0, 420], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'})}} />
					<Ticks text={location} at={6} />
				</div>
			)}
			{chip && f >= chip.at && (
				<div style={{position: 'absolute', right: tall ? 70 : 110, top: tall ? 320 : 86, opacity: fade(f, chip.at, chip.at + 3, chip.at + 80, chip.at + 92), font: `400 30px ${MONO}`, letterSpacing: 4, color: '#f1eee6', padding: '10px 18px', border: '2px solid rgba(241,238,230,0.5)', background: 'rgba(10,11,12,0.55)', display: 'flex', alignItems: 'center', gap: 14}}>
					<span style={{width: 12, height: 12, borderRadius: 6, background: RED, opacity: Math.floor(f / 15) % 2 ? 0.3 : 1}} />
					<Typed text={chip.text} at={chip.at + 2} f={f} />
					<Ticks text={chip.text} at={chip.at + 2} />
				</div>
			)}
		</>
	);
};
