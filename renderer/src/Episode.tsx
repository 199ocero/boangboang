import React, {useMemo} from 'react';
import {AbsoluteFill, Audio, Sequence, staticFile} from 'remotion';
import {detailsFor, setsFor} from './episodeComponents';
import {SceneView} from './Scene';
import type {Episode} from './schema';
import {CARD_FRAMES, timeline} from './timeline';
import {ChapterIntro} from './ui/Card';
import {ChapterMusic} from './ui/Music';

export const EpisodeVideo: React.FC<Episode> = (ep) => {
	const {chapters} = useMemo(() => timeline(ep), [ep]);
	const sets = setsFor(ep.slug);
	const details = detailsFor(ep.slug);
	return (
		<AbsoluteFill style={{background: '#000'}}>
			{chapters.map((c, i) => {
				const first = c.scenes.find((s) => s.scene.kind !== 'card');
				let prev = '';
				return (
					<React.Fragment key={i}>
						<Sequence from={c.from} durationInFrames={CARD_FRAMES}>
							<ChapterIntro n={i + 1} of={chapters.length} title={ep.chapters[i].title} bg={first && <SceneView t={first} cast={ep.cast} sets={sets} details={details} still />} />
						</Sequence>
						{ep.chapters[i].music && <ChapterMusic c={c} file={ep.chapters[i].music!.file} gain={ep.chapters[i].music!.gain} trim={ep.chapters[i].music!.trim} />}
						{ep.chapters[i].audio && (
							<Sequence from={c.audioFrom} layout="none">
								<Audio src={staticFile(ep.chapters[i].audio!)} />
							</Sequence>
						)}
						{c.scenes.map((s, j) => {
							// lower-third the first time the story arrives somewhere in this chapter
							const here = s.scene.kind === 'card' ? prev : s.scene.set;
							const location = here !== prev && s.scene.kind !== 'card' ? sets[here]?.name : undefined;
							prev = here;
							return (
								<Sequence key={j} from={s.from} durationInFrames={s.frames}>
									<SceneView t={s} cast={ep.cast} sets={sets} details={details} location={location} />
								</Sequence>
							);
						})}
					</React.Fragment>
				);
			})}
		</AbsoluteFill>
	);
};
