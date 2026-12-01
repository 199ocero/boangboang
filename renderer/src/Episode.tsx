import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {SceneView} from './Scene';
import type {Episode} from './schema';
import {CARD_FRAMES, timeline} from './timeline';
import {ChapterCard} from './ui/Card';

export const EpisodeVideo: React.FC<Episode> = (ep) => {
	const {chapters} = useMemo(() => timeline(ep), [ep]);
	return (
		<AbsoluteFill style={{background: '#000'}}>
			{chapters.map((c, i) => (
				<React.Fragment key={i}>
					<Sequence from={c.from} durationInFrames={CARD_FRAMES}>
						<ChapterCard n={i + 1} title={ep.chapters[i].title} />
					</Sequence>
					{ep.chapters[i].audio && (
						<Sequence from={c.audioFrom} layout="none">
							<Audio src={staticFile(ep.chapters[i].audio!)} />
						</Sequence>
					)}
					{c.scenes.map((s, j) => (
						<Sequence key={j} from={s.from} durationInFrames={s.frames}>
							<SceneView t={s} cast={ep.cast} />
						</Sequence>
					))}
				</React.Fragment>
			))}
		</AbsoluteFill>
	);
};
