import React from 'react';
import {useCurrentFrame} from 'remotion';
import {wordsOf} from '../timeline';

/** One big word at a time, like the reference. */
export const Captions: React.FC<{narration: string; words: number[]}> = ({narration, words}) => {
	const f = useCurrentFrame();
	const list = wordsOf(narration);
	let i = -1;
	for (let k = 0; k < words.length; k++) if (words[k] <= f) i = k;
	if (i < 0 || !list[i]) return null;
	const word = list[i].replace(/^[^\w\d:'$%]+|[^\w\d:'$%]+$/g, '').toUpperCase();
	return (
		<div style={{position: 'absolute', bottom: 120, width: '100%', textAlign: 'center', font: '700 84px "Chalkboard SE", "Comic Sans MS", sans-serif', color: '#fbf7ee', WebkitTextStroke: '10px #2a2420', paintOrder: 'stroke', letterSpacing: 2}}>
			{word}
		</div>
	);
};
