// A chapter's score: one licensed track (normalised to about -16 LUFS by its `gain`) looped under the chapter. It swells on the chapter card, sits as a low bed
// under the narration (lifting a little in the pauses between lines), and fades out into the next chapter's card.
import React from 'react';
import {Audio, Sequence, interpolate, staticFile} from 'remotion';
import type {TimedChapter} from '../timeline';
import {CARD_FRAMES} from '../timeline';

export const MUSIC_TAIL = 45; // frames a chapter's music keeps fading under the next chapter's card
const CARD = 0.4; // under the chapter title: the music carries the card
const BED = 0.085; // under the narration: felt, never competing with the voice
const PAUSE = 0.14; // in a gap of more than ~1.2 s between spoken words

export const ChapterMusic: React.FC<{c: TimedChapter; file: string; gain?: number | null; trim?: number | null}> = ({c, file, gain, trim}) => {
	// frames (chapter-relative) where the narrator is speaking: from each scene's words
	const spoken = c.scenes.flatMap((s) => s.words.map((w) => s.from - c.from + w));
	const quiet = (f: number) => {
		const near = spoken.some((w) => f >= w - 12 && f <= w + 36); // a word's sound runs ~1 s past its start
		return !near && f > CARD_FRAMES + 20;
	};
	const end = c.frames;
	return (
		<Sequence from={c.from} durationInFrames={end + MUSIC_TAIL} layout="none">
			<Audio
				src={staticFile(file)}
				loop
				trimBefore={Math.round((trim ?? 0) * 30)}
				volume={(f) => {
					const k = gain ?? 1;
					const card = interpolate(f, [0, 20, CARD_FRAMES - 10, CARD_FRAMES + 25], [0, CARD, CARD, BED], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
					// pauses: ease toward the pause level, judged on a short window so it never pumps word to word
					const p = [0, 8, 16, 24].filter((d) => quiet(f - d)).length / 4;
					const level = f < CARD_FRAMES + 25 ? card : BED + (PAUSE - BED) * p;
					const out = interpolate(f, [end - 30, end + MUSIC_TAIL], [1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
					return level * out * k;
				}}
			/>
		</Sequence>
	);
};
