// Validates every episodes/*/episode.json against the renderer's schema.
import {readdirSync, readFileSync, existsSync} from 'node:fs';
import {Episode, lib} from './schema.ts';

const root = new URL('../../episodes/', import.meta.url);
let bad = 0;
for (const slug of readdirSync(root)) {
	const file = new URL(`${slug}/episode.json`, root);
	if (!existsSync(file)) continue;
	const r = Episode.safeParse(JSON.parse(readFileSync(file, 'utf8')));
	// every scene's set must be one of the episode's own locations, drawn in its components
	const ids = new Set(r.data?.locations?.map((l) => l.id) ?? []);
	const strays: string[] = r.success && ids.size ? r.data.chapters.flatMap((c) => c.scenes.filter((s) => s.kind !== 'card' && !ids.has(s.set)).map((s) => s.set)) : [];
	const comps = existsSync(new URL(`${slug}/components/sets.tsx`, root));
	// every prop, held item and insert focus must be a library prop, a cast id or one of the episode's details
	const detailsFile = new URL(`${slug}/components/details.tsx`, root);
	const src = existsSync(detailsFile) ? readFileSync(detailsFile, 'utf8') : '';
	const has = (id: string) => new RegExp(`^\\s*${id}\\s*:`, 'm').test(src);
	const cast = new Set(r.data?.cast.map((c) => c.id) ?? []);
	const unknown = new Set<string>();
	for (const sc of r.success ? r.data.chapters.flatMap((c) => c.scenes) : []) {
		for (const p of sc.props) if (!(lib.props as string[]).includes(p.kind) && !has(p.kind)) unknown.add(p.kind);
		for (const id of [...sc.actors.map((a) => a.hold), ...sc.beats.map((b) => b.hold)]) if (id && id !== 'none' && !has(id)) unknown.add(id);
		for (const b of sc.beats) if (b.prop && !sc.props.some((p) => p.kind === b.prop)) unknown.add(`${b.prop} (cued but not in the scene's props)`);
		if (sc.kind === 'closeup' && sc.focus && !cast.has(sc.focus) && !has(sc.focus)) unknown.add(sc.focus);
	}
	strays.push(...[...unknown].map((u) => `detail ${u}`));
	if (r.success && (strays.length || !comps)) {
		bad++;
		console.error(`FAIL ${slug}\n${strays.length ? `  unknown sets or details: ${[...new Set(strays)].join(', ')}\n` : ''}${comps ? '' : `  no components: run \`boang sets ${slug}\`\n`}`);
	} else if (r.success) console.log(`ok   ${slug}`);
	else {
		bad++;
		console.error(`FAIL ${slug}\n${r.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
	}
}
process.exit(bad ? 1 : 0);
