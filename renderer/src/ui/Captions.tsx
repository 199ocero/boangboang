import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import {wordsOf} from '../timeline';

const MAX = 12; // words per caption line
const END = /[.!?…]["')\]]*$/;

/** The current sentence (long ones split into chunks); words light up as the narrator reaches them. */
export const Captions: React.FC<{narration: string; words: number[]}> = ({narration, words}) => {
	const f = useCurrentFrame();
	const {width, height} = useVideoConfig();
	const tall = height > width; // Shorts: bigger, fewer words, above the title/buttons the app draws at the bottom
	const max = tall ? 6 : MAX;
	const list = wordsOf(narration);
	let i = -1;
	for (let k = 0; k < words.length; k++) if (words[k] <= f) i = k;
	if (i < 0 || !list[i]) return null;
	// chunk start = after the last sentence end (or MAX-word break) before word i
	let start = 0;
	for (let k = 0; k < i; k++) if (END.test(list[k]) || k + 1 - start >= max) start = k + 1;
	let end = start;
	while (end < list.length - 1 && !END.test(list[end]) && end + 1 - start < max) end++;
	return (
		<div style={{position: 'absolute', bottom: tall ? 520 : 46, width: '100%', textAlign: 'center', font: `${tall ? 700 : 600} ${tall ? 64 : 46}px "Avenir Next", "Helvetica Neue", Arial, sans-serif`, letterSpacing: 0.5, lineHeight: tall ? 1.25 : undefined, textShadow: '0 2px 12px rgba(0,0,0,0.9), 0 0 3px rgba(0,0,0,0.7)', padding: tall ? '0 70px' : '0 240px', boxSizing: 'border-box'}}>
			{list.slice(start, end + 1).map((w, k) => (
				<span key={k} style={{color: start + k <= i ? '#f1eee6' : 'rgba(241,238,230,0.38)'}}>
					{w}{' '}
				</span>
			))}
		</div>
	);
};
