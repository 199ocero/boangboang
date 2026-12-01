// Each episode ships its own sets and story details in episodes/<slug>/components; the renderer only owns the theme.
import type {DetailDef, SetDef, ThumbDef} from './theme/kit';

// webpack bundles every episode's components; the episode's `slug` picks its own.
const ctx = require.context('../../episodes', true, /^\.\/[^/]+\/components\/(sets|details|thumbnail)\.tsx$/);

export function setsFor(slug: string | null | undefined): Record<string, SetDef> {
	const key = `./${slug}/components/sets.tsx`;
	if (!slug || !ctx.keys().includes(key)) throw new Error(`No sets for episode "${slug}". Build episodes/${slug}/components/sets.tsx (boang sets ${slug}).`);
	return ctx(key).SETS ?? {};
}

/** The episode's story objects (episodes/<slug>/components/details.tsx); none is fine. */
export function detailsFor(slug: string | null | undefined): Record<string, DetailDef> {
	const key = `./${slug}/components/details.tsx`;
	return slug && ctx.keys().includes(key) ? (ctx(key).DETAILS ?? {}) : {};
}

/** The episode's own thumbnail art (episodes/<slug>/components/thumbnail.tsx), if it draws one. */
export function thumbnailFor(slug: string | null | undefined): ThumbDef | undefined {
	const key = `./${slug}/components/thumbnail.tsx`;
	return slug && ctx.keys().includes(key) ? ctx(key).THUMBNAIL : undefined;
}
