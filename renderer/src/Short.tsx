// A YouTube Short cut from a finished episode (episode.json `shorts[n]`): runs of its scenes back to back, drawn
// natively at 9:16 (SceneView re-frames itself for a tall frame), a hook up top, and a "full story" card at the end.
// Audio is only what the long form already has: the chapter narration sliced by scene, the scenes' own sfx, the score.
import React from 'react';
import {AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame} from 'remotion';
import {detailsFor, setsFor} from './episodeComponents';
import {SceneView} from './Scene';
import type {Episode} from './schema';
import {KEYS} from './theme/sfx';
import {timeline} from './timeline';
import {Grain} from './ui/Grain';

export const CTA_FRAMES = 105; // the end card, 3.5 s
const BRIDGE_FRAMES = 45; // a time-skip between two clips, 1.5 s
const HOOK_FRAMES = 96;
const BED = 0.1; // the score under the narration (a touch above the long form's 0.085: no chapter card to carry it)
const SWELL = 0.4; // ...and under the end card
const MONO = '"PT Mono", "Andale Mono", Menlo, monospace';
const HEAD = '"DIN Condensed", "Avenir Next Condensed", "Arial Narrow", sans-serif';
const RED = '#d0392b';
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export type ShortProps = Episode & {short?: number};

/** Where each clip sits in the short and in the episode's timeline. */
export function shortPlan(ep: Episode, n = 0) {
	const sh = ep.shorts?.[n];
	if (!sh) return {sh, parts: [], total: 1};
	const {chapters} = timeline(ep);
	let at = 0;
	const parts = sh.clips.map((c) => {
		const bridge = c.bridge ? at : -1; // the time-skip card plays first, then the clip
		if (c.bridge) at += BRIDGE_FRAMES;
		const ch = chapters[c.chapter];
		const scenes = ch?.scenes.slice(c.from, c.to + 1) ?? [];
		if (!scenes.length) throw new Error(`shorts[${n}]: chapter ${c.chapter} scenes ${c.from}..${c.to} do not exist`);
		const start = scenes[0].from;
		const frames = scenes[scenes.length - 1].from + scenes[scenes.length - 1].frames - start;
		const part = {clip: c, ch, scenes, at, start, frames, bridge};
		at += frames;
		return part;
	});
	return {sh, parts, total: at + CTA_FRAMES};
}

/** The hook: 2-5 huge words in the thumbnail's style, the last one red. */
const Hook: React.FC<{text: string}> = ({text}) => {
	const f = useCurrentFrame();
	const words = text.toUpperCase().split(' ');
	const pop = interpolate(f, [0, 6], [1.15, 1], clamp);
	const op = interpolate(f, [0, 3, HOOK_FRAMES - 14, HOOK_FRAMES], [0, 1, 1, 0], clamp);
	const stroke = {WebkitTextStroke: '8px #000', paintOrder: 'stroke', textShadow: '0 8px 30px rgba(0,0,0,0.9)'} as const;
	return (
		<div style={{position: 'absolute', top: 230, left: 60, right: 60, textAlign: 'center', opacity: op, transform: `scale(${pop})`, font: '400 128px Impact, "DIN Condensed", "Arial Black", sans-serif', lineHeight: 0.95, letterSpacing: 2}}>
			<span style={{color: '#fff', ...stroke}}>{words.slice(0, -1).join(' ')} </span>
			<span style={{color: '#ff2a1f', ...stroke}}>{words[words.length - 1]}</span>
		</div>
	);
};

/** A time-skip between two clips: black, the show's typed mono chip ("DAYS LATER · 2:00 AM"), its own key ticks. */
const Bridge: React.FC<{text: string}> = ({text}) => {
	const f = useCurrentFrame();
	const shown = text.slice(0, Math.max(0, Math.floor((f - 4) * 1.4)));
	const op = interpolate(f, [0, 4, BRIDGE_FRAMES - 8, BRIDGE_FRAMES], [0, 1, 1, 0], clamp);
	return (
		<AbsoluteFill style={{background: '#050607', alignItems: 'center', justifyContent: 'center'}}>
			<Grain amount={0.1} />
			<div style={{opacity: op, font: `400 52px ${MONO}`, letterSpacing: 6, color: '#f1eee6', display: 'flex', alignItems: 'center', gap: 22, marginTop: -200}}>
				<span style={{width: 18, height: 18, borderRadius: 9, background: RED, opacity: Math.floor(f / 10) % 2 ? 0.3 : 1}} />
				{shown}
				<span style={{color: RED, opacity: Math.floor(f / 8) % 2 ? 1 : 0}}>▍</span>
			</div>
			{[...text].map((c, i) =>
				c !== ' ' && i % 2 === 0 ? (
					<Sequence key={i} from={4 + Math.round(i / 1.4)} layout="none">
						<Audio src={KEYS[i % KEYS.length]} volume={0.2} />
					</Sequence>
				) : null,
			)}
		</AbsoluteFill>
	);
};

/** The end card: the long form's thumbnail, and where to find it. */
const FullStory: React.FC<{thumb: boolean}> = ({thumb}) => {
	const f = useCurrentFrame();
	const k = (a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clamp, easing: (t) => 1 - (1 - t) ** 3});
	return (
		<AbsoluteFill style={{background: '#0b0c0d', alignItems: 'center', justifyContent: 'center', opacity: k(0, 6)}}>
			<Grain amount={0.09} />
			<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 44, marginTop: -260}}>
				<div style={{display: 'flex', alignItems: 'center', gap: 18, font: `400 30px ${MONO}`, letterSpacing: 6, color: '#8b8f94', opacity: k(2, 10)}}>
					<span style={{width: 14, height: 14, background: RED}} />
					THE STORY CONTINUES
				</div>
				<div style={{font: `700 116px ${HEAD}`, color: '#ece8de', textTransform: 'uppercase', textAlign: 'center', lineHeight: 0.95, letterSpacing: 2, padding: '0 70px', clipPath: `inset(-20px ${100 - k(4, 22) * 100}% -20px 0)`}}>
					Full story on my channel
				</div>
				{thumb && (
					<div style={{width: 900, height: 506, overflow: 'hidden', border: '3px solid rgba(236,232,222,0.55)', boxShadow: '0 20px 60px rgba(0,0,0,0.8)', opacity: k(10, 20), transform: `translateY(${(1 - k(10, 24)) * 30}px)`}}>
						<Img src={staticFile('thumbnail.jpg')} style={{width: '100%', height: '100%', objectFit: 'cover', transform: `scale(${1 + 0.06 * (f / CTA_FRAMES)})`}} />
					</div>
				)}
				<div style={{font: `400 40px ${MONO}`, letterSpacing: 5, color: '#f1eee6', opacity: k(22, 30), display: 'flex', alignItems: 'center', gap: 18}}>
					<span style={{color: RED, transform: `translateY(${6 * Math.sin(f * 0.3)}px)`}}>▼</span>
					TAP THE LINK BELOW
				</div>
			</div>
		</AbsoluteFill>
	);
};

export const ShortVideo: React.FC<ShortProps> = (ep) => {
	const {sh, parts, total} = shortPlan(ep, ep.short ?? 0);
	if (!sh) throw new Error(`episode.json has no shorts[${ep.short ?? 0}] (run \`boang shorts\`).`);
	const sets = setsFor(ep.slug);
	const details = detailsFor(ep.slug);
	return (
		<AbsoluteFill style={{background: '#000'}}>
			{parts.map((p, i) => {
				const chapter = ep.chapters[p.clip.chapter];
				const last = i === parts.length - 1;
				const len = p.frames + (last ? CTA_FRAMES : 0);
				const first = i > 0 && p.scenes.find((s) => s.scene.kind !== 'card'); // the hook covers the first clip's place label
				return (
					<React.Fragment key={i}>
					{p.bridge >= 0 && (
						<Sequence from={p.bridge} durationInFrames={BRIDGE_FRAMES}>
							<Bridge text={p.clip.bridge!} />
						</Sequence>
					)}
					<Sequence from={p.at} durationInFrames={len}>
						{p.scenes.map((s, j) => (
							<Sequence key={j} from={s.from - p.start} durationInFrames={s.frames}>
								<SceneView t={s} cast={ep.cast} sets={sets} details={details} location={s === first ? sets[s.scene.set]?.name : undefined} />
							</Sequence>
						))}
						{chapter.audio && (
							<Sequence durationInFrames={p.frames} layout="none">
								{/* a few frames of fade at each cut so a join never clicks */}
								<Audio src={staticFile(chapter.audio)} trimBefore={p.start - p.ch.audioFrom} volume={(f) => Math.min(1, f / 3, (p.frames - f) / 3)} />
							</Sequence>
						)}
						{chapter.music && (
							// shortcut: assumes the clip's spot in the score is inside the track's first play (true for zombie); wrap by track length if a long chapter overruns it
							<Audio
								src={staticFile(chapter.music.file)}
								loop
								trimBefore={Math.round((chapter.music.trim ?? 0) * 30) + p.start - p.ch.from}
								volume={(f) => {
									const lvl = last ? interpolate(f, [p.frames - 10, p.frames + 15], [BED, SWELL], clamp) : BED;
									return lvl * (chapter.music!.gain ?? 1) * interpolate(f, [0, 12, len - 20, len], [0, 1, 1, 0], clamp);
								}}
							/>
						)}
					</Sequence>
					</React.Fragment>
				);
			})}
			<Sequence durationInFrames={HOOK_FRAMES}>
				<Hook text={sh.hook} />
			</Sequence>
			<Sequence from={total - CTA_FRAMES}>
				<FullStory thumb={!!ep.thumbnail} />
			</Sequence>
		</AbsoluteFill>
	);
};
