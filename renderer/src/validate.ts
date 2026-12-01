// Validates every episodes/*/episode.json against the renderer's schema.
import {readdirSync, readFileSync, existsSync} from 'node:fs';
import {Episode} from './schema.ts';

const root = new URL('../../episodes/', import.meta.url);
let bad = 0;
for (const slug of readdirSync(root)) {
	const file = new URL(`${slug}/episode.json`, root);
	if (!existsSync(file)) continue;
	const r = Episode.safeParse(JSON.parse(readFileSync(file, 'utf8')));
	if (r.success) console.log(`ok   ${slug}`);
	else {
		bad++;
		console.error(`FAIL ${slug}\n${r.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`).join('\n')}`);
	}
}
process.exit(bad ? 1 : 0);
