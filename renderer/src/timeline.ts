import type {Episode, Scene} from './schema';

export const FPS = 30;
export const CARD_FRAMES = 90; // chapter intro before each chapter's narration (ui/Card.tsx CHAPTER_FRAMES)
const WORD_SEC = 0.4; // ~150 wpm, matches the reference; used only before `boang voice` has run
const SCENE_GAP = 0.3;

export type TimedScene = {scene: Scene; from: number; frames: number; words: number[]};
export type TimedChapter = {from: number; audioFrom: number; frames: number; scenes: TimedScene[]};

export const wordsOf = (s: string) => s.split(/\s+/).filter(Boolean);

// Estimated timings so a script can be previewed before it is voiced.
function estimate(scenes: Scene[]) {
	let t = 0;
	const out = scenes.map((s) => {
		const start = t;
		const words = wordsOf(s.narration).map((_, i) => start + i * WORD_SEC);
		t += Math.max(words.length * WORD_SEC, 1.5) + SCENE_GAP;
		return {start, words};
	});
	return {out, duration: t};
}

export function timeline(ep: Episode) {
	let frame = 0;
	const chapters: TimedChapter[] = ep.chapters.map((ch) => {
		const voiced = ch.scenes.every((s) => s.start != null && s.words) && ch.duration != null;
		const est = estimate(ch.scenes);
		const starts = voiced ? ch.scenes.map((s) => s.start!) : est.out.map((o) => o.start);
		const duration = voiced ? ch.duration! + 0.6 : est.duration;
		const audioFrom = frame + CARD_FRAMES;
		const scenes = ch.scenes.map((scene, i) => {
			const from = Math.round(starts[i] * FPS);
			const to = Math.round((i + 1 < starts.length ? starts[i + 1] : duration) * FPS);
			const words = (voiced ? scene.words! : est.out[i].words).map((w) => Math.round((w - starts[i]) * FPS));
			return {scene, from: audioFrom + from, frames: Math.max(to - from, 1), words};
		});
		const frames = CARD_FRAMES + Math.round(duration * FPS);
		const c = {from: frame, audioFrom, frames, scenes};
		frame += frames;
		return c;
	});
	return {chapters, total: Math.max(frame, 1)};
}
