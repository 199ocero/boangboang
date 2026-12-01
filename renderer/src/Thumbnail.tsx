// The episode's YouTube thumbnail: one shot built from the episode's own sets, cast and details (episode.json
// `thumbnail`), framed tight with no captions, punched up for a small screen, with 2-3 huge words over it.
import React from 'react';
import {AbsoluteFill, Sequence} from 'remotion';
import {detailsFor, setsFor, thumbnailFor} from './episodeComponents';
import {SceneView} from './Scene';
import type {Episode} from './schema';

export const ThumbnailView: React.FC<Episode> = (ep) => {
	const th = ep.thumbnail;
	if (!th) throw new Error('episode.json has no `thumbnail` (scene, camera, title).');
	// an episode that draws its own thumbnail art wins over the staged-scene fallback
	const Own = thumbnailFor(ep.slug);
	if (Own) return <Own cast={ep.cast} title={th.title} sub={th.sub} />;
	if (!th.scene) throw new Error('thumbnail: add `scene` (or draw components/thumbnail.tsx)');
	const t = {scene: {...th.scene, narration: '.', beats: th.scene.beats ?? []}, from: 0, frames: 1, words: [0]};
	const [first, ...rest] = th.title.split(' ');
	return (
		<AbsoluteFill style={{background: '#000'}}>
			{/* thumbnails are seen tiny: brighter and punchier than the film's grade */}
			<AbsoluteFill style={{filter: 'brightness(1.18) contrast(1.18) saturate(1.25)'}}>
				{/* a moment into the shot (a still is one frame long, so offset rather than Freeze): poses settled, eyes open */}
				<Sequence from={-(th.frame ?? 30)} layout="none">
					<SceneView t={t} cast={ep.cast} sets={setsFor(ep.slug)} details={detailsFor(ep.slug)} still cam={th.camera ?? undefined} />
				</Sequence>
			</AbsoluteFill>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse 60% 70% at 62% 45%, rgba(0,0,0,0) 40%, rgba(0,0,0,0.6) 100%)'}} />
			<div style={{position: 'absolute', left: 70, bottom: 60, font: '400 210px Impact, "DIN Condensed", "Arial Black", sans-serif', lineHeight: 0.88, letterSpacing: 2, textTransform: 'uppercase'}}>
				<div style={{color: '#ffffff', WebkitTextStroke: '10px #000', paintOrder: 'stroke', textShadow: '0 10px 40px rgba(0,0,0,0.9)'}}>{first}</div>
				<div style={{color: '#ff2a1f', WebkitTextStroke: '10px #000', paintOrder: 'stroke', textShadow: '0 0 50px rgba(255,40,30,0.55), 0 10px 40px rgba(0,0,0,0.9)'}}>{rest.join(' ')}</div>
			</div>
			{th.sub && (
				<div style={{position: 'absolute', right: 70, top: 60, padding: '14px 26px', background: '#d0201a', color: '#fff', font: '700 64px "DIN Condensed", Impact, sans-serif', letterSpacing: 4, boxShadow: '0 8px 30px rgba(0,0,0,0.7)'}}>{th.sub}</div>
			)}
		</AbsoluteFill>
	);
};
