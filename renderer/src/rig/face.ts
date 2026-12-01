import {CanvasTexture, SRGBColorSpace} from 'three';

const cache = new Map<string, CanvasTexture>();

/** Flat decal face (blocky-avatar style), drawn once per expression + skin. */
export function faceTexture(expression: string, skin: string) {
	const key = `${expression}:${skin}`;
	if (cache.has(key)) return cache.get(key)!;
	const c = document.createElement('canvas');
	c.width = c.height = 256;
	const g = c.getContext('2d')!;
	g.fillStyle = g.strokeStyle = '#1d1a18';
	g.lineCap = 'round';
	g.lineWidth = 12;
	const line = (x1: number, y1: number, x2: number, y2: number) => {
		g.beginPath();
		g.moveTo(x1, y1);
		g.lineTo(x2, y2);
		g.stroke();
	};
	const ellipse = (x: number, y: number, rx: number, ry: number, fill = '#1d1a18') => {
		g.fillStyle = fill;
		g.beginPath();
		g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
		g.fill();
	};
	const arc = (x: number, y: number, r: number, a: number, b: number) => {
		g.beginPath();
		g.arc(x, y, r, a, b);
		g.stroke();
	};

	if (skin === 'zombie') {
		ellipse(88, 112, 24, 24, '#f4f1e4');
		ellipse(168, 112, 24, 24, '#f4f1e4');
		ellipse(92, 116, 7, 7);
		ellipse(164, 108, 7, 7);
		ellipse(128, 186, 34, 20);
	} else if (expression === 'scared') {
		for (const x of [88, 168]) {
			ellipse(x, 110, 28, 30, '#1d1a18');
			ellipse(x, 110, 22, 24, '#ffffff');
			ellipse(x, 114, 9, 9);
		}
		ellipse(128, 190, 18, 22);
	} else {
		ellipse(88, 112, 14, 22);
		ellipse(168, 112, 14, 22);
		if (expression === 'happy') arc(128, 150, 52, 0.2 * Math.PI, 0.8 * Math.PI);
		else if (expression === 'angry') {
			line(60, 66, 112, 88);
			line(196, 66, 144, 88);
			arc(128, 222, 42, 1.25 * Math.PI, 1.75 * Math.PI);
		} else if (expression === 'determined') {
			line(62, 78, 112, 84);
			line(194, 78, 144, 84);
			line(100, 182, 156, 182);
		} else line(108, 182, 148, 182);
	}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	cache.set(key, t);
	return t;
}

/**
 * Manhwa sphere-head face, painted on an equirectangular map (SphereGeometry UVs: u=0.25 faces +z).
 * Each expression = eyes + mouth + optional extras (tears, sweat, blush, vein); a small hooked nose on every face.
 */
type Eyes = {k: 'slit'; slant: number; lid?: boolean} | {k: 'round'; r: number} | {k: 'closed'} | {k: 'chevron'} | {k: 'mixed'};
type Mouth = 'flat' | 'firm' | 'smile' | 'grin' | 'laugh' | 'frown' | 'o' | 'teeth' | 'smirk' | 'wavy' | 'wail';
type Extra = 'tears' | 'streams' | 'sweat' | 'blush' | 'vein';
const FACES: Record<string, {eyes: Eyes; mouth: Mouth; extras?: Extra[]}> = {
	neutral: {eyes: {k: 'slit', slant: 4}, mouth: 'flat'},
	determined: {eyes: {k: 'slit', slant: 26}, mouth: 'firm'},
	angry: {eyes: {k: 'slit', slant: 46}, mouth: 'teeth', extras: ['vein']},
	happy: {eyes: {k: 'closed'}, mouth: 'smile'},
	laughing: {eyes: {k: 'chevron'}, mouth: 'laugh', extras: ['tears']},
	smirk: {eyes: {k: 'slit', slant: 10, lid: true}, mouth: 'smirk'},
	sad: {eyes: {k: 'slit', slant: -28}, mouth: 'frown'},
	crying: {eyes: {k: 'slit', slant: -34}, mouth: 'wail', extras: ['streams']},
	surprised: {eyes: {k: 'round', r: 26}, mouth: 'o'},
	scared: {eyes: {k: 'round', r: 32}, mouth: 'wavy', extras: ['sweat']},
	worried: {eyes: {k: 'slit', slant: -20}, mouth: 'wavy', extras: ['sweat']},
	embarrassed: {eyes: {k: 'slit', slant: -8, lid: true}, mouth: 'wavy', extras: ['blush', 'sweat']},
	confused: {eyes: {k: 'mixed'}, mouth: 'smirk', extras: ['sweat']},
	bored: {eyes: {k: 'slit', slant: 0, lid: true}, mouth: 'flat'},
};

export function sphereFace(expression: string, skin: string, skinHex: string) {
	const key = `sphere:${expression}:${skin}`;
	if (cache.has(key)) return cache.get(key)!;
	const c = document.createElement('canvas');
	c.width = 1024;
	c.height = 512;
	const g = c.getContext('2d')!;
	const ink = '#14121c';
	g.fillStyle = skinHex;
	g.fillRect(0, 0, 1024, 512);
	g.lineCap = g.lineJoin = 'round';
	const fill = (col: string, path: () => void) => {
		g.fillStyle = col;
		g.beginPath();
		path();
		g.fill();
	};
	const stroke = (w: number, path: () => void, col = ink) => {
		g.strokeStyle = col;
		g.lineWidth = w;
		g.beginPath();
		path();
		g.stroke();
	};
	// tapered brush stroke: pointed ends, ~t/2 px thick in the middle
	const lens = (ax: number, ay: number, cx: number, cy: number, bx: number, by: number, t: number) =>
		fill(ink, () => {
			g.moveTo(ax, ay);
			g.quadraticCurveTo(cx, cy, bx, by);
			g.quadraticCurveTo(cx, cy + t, ax, ay);
		});
	const X = 256, Y = 236, MY = Y + 98; // front of the head: eye line, mouth line
	const zombie = skin === 'zombie';
	const face = zombie ? {eyes: {k: 'round', r: 26} as Eyes, mouth: 'flat' as Mouth} : (FACES[expression] ?? FACES.neutral);

	const slit = (s: number, e: number, slant: number, lid?: boolean) => {
		const ox = e + s * 52, oy = Y - 10 - slant / 2;
		const ix = e - s * 42, iy = Y - 10 + slant / 2;
		const drop = lid ? 10 : 0; // half-lidded: lid sits lower and flatter
		lens(ox, oy + drop, e, (oy + iy) / 2 - 10 + drop, ix, iy + drop, 34);
		const at = (k: number) => [ox + (ix - ox) * k, oy + (iy - oy) * k + 6 + drop] as const;
		const fang = (k: number, w: number, len: number) => {
			const [x, y] = at(k);
			fill(ink, () => {
				g.moveTo(x - w, y - 4);
				g.lineTo(x + w, y - 4);
				g.lineTo(x + s * 2, y + len);
			});
		};
		fang(0.04, 6, 22); // outer hook
		fang(lid ? 0.5 : 0.62, 9, lid ? 20 : 34); // pupil, hanging toward the inner corner
	};
	const round = (e: number, r: number, uneven = 1) => {
		stroke(10, () => g.ellipse(e, Y, r * uneven, r * 1.2 * uneven, 0, 0, Math.PI * 2));
		fill(ink, () => g.arc(e, Y + 4, r * 0.3, 0, Math.PI * 2));
	};

	for (const s of [-1, 1]) {
		const e = X + s * 74; // eye centre; s*dx points outward
		const ey = face.eyes;
		if (zombie) round(e + s * 4, 24, s < 0 ? 1.2 : 0.9);
		else if (ey.k === 'slit') slit(s, e, ey.slant, ey.lid);
		else if (ey.k === 'round') round(e, ey.r);
		else if (ey.k === 'closed') lens(e + s * 44, Y + 14, e, Y - 40, e - s * 44, Y + 14, 30);
		else if (ey.k === 'chevron')
			stroke(14, () => {
				g.moveTo(e + s * 30, Y - 26);
				g.lineTo(e - s * 22, Y);
				g.lineTo(e + s * 30, Y + 26);
			});
		else if (ey.k === 'mixed') s < 0 ? round(e, 24) : slit(s, e, 30);
	}

	// nose: small hooked tick, like a manhwa line nose
	lens(X + 6, Y + 34, X + 16, Y + 56, X - 4, Y + 62, 12);

	const m = face.mouth;
	if (m === 'flat') lens(X - 26, MY, X, MY - 2, X + 26, MY, 12);
	else if (m === 'firm') lens(X - 34, MY + 4, X, MY - 6, X + 34, MY + 4, 14);
	else if (m === 'frown') lens(X - 34, MY + 12, X, MY - 22, X + 34, MY + 12, 14);
	else if (m === 'smirk') lens(X - 28, MY + 2, X + 14, MY + 10, X + 36, MY - 14, 14);
	else if (m === 'o') stroke(10, () => g.ellipse(X, MY, 13, 17, 0, 0, Math.PI * 2));
	else if (m === 'wavy')
		stroke(8, () => {
			g.moveTo(X - 34, MY);
			for (let i = 1; i <= 6; i++) g.lineTo(X - 34 + i * 11.3, MY + (i % 2 ? -7 : 5));
		});
	else if (m === 'smile' || m === 'laugh' || m === 'grin' || m === 'wail') {
		const w = m === 'laugh' ? 50 : m === 'wail' ? 34 : 40;
		const h = m === 'laugh' ? 52 : m === 'wail' ? 40 : 30;
		const up = m !== 'wail'; // wail = open mouth with the flat side at the bottom
		fill(ink, () => (up ? g.ellipse(X, MY - 8, w, h, 0, 0, Math.PI) : g.ellipse(X, MY + 22, w, h, 0, Math.PI, Math.PI * 2)));
		fill('#e0646a', () => g.ellipse(X, up ? MY - 8 + h * 0.72 : MY + 6, w * 0.5, h * 0.24, 0, 0, Math.PI * 2));
	} else if (m === 'teeth') {
		fill('#ffffff', () => g.roundRect(X - 42, MY - 16, 84, 32, 10));
		stroke(7, () => {
			g.roundRect(X - 42, MY - 16, 84, 32, 10);
			g.moveTo(X - 42, MY);
			g.lineTo(X + 42, MY);
			for (const dx of [-21, 0, 21]) {
				g.moveTo(X + dx, MY - 16);
				g.lineTo(X + dx, MY + 16);
			}
		});
	}

	for (const ex of face.extras ?? []) {
		if (ex === 'sweat')
			fill('#9fd0ff', () => {
				g.moveTo(392, 168);
				g.quadraticCurveTo(414, 210, 392, 218);
				g.quadraticCurveTo(370, 210, 392, 168);
			});
		if (ex === 'blush')
			for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke(6, () => {
				const x = X + s * 96 + i * 16 - 16;
				g.moveTo(x + 8, Y + 50);
				g.lineTo(x - 4, Y + 72);
			}, '#ff7f8f');
		if (ex === 'tears') for (const s of [-1, 1]) fill('#9fd0ff', () => g.ellipse(X + s * 128, Y + 4, 9, 13, 0, 0, Math.PI * 2));
		if (ex === 'streams')
			for (const s of [-1, 1]) {
				g.globalAlpha = 0.85;
				fill('#9fd0ff', () => g.roundRect(X + s * 70 - 10, Y + 4, 20, 110, 10));
				g.globalAlpha = 1;
			}
		if (ex === 'vein') // cross-popping anger mark, upper side of the head
			stroke(9, () => {
				const vx = 360, vy = 140;
				for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
					g.moveTo(vx + a * 8, vy + b * 22);
					g.quadraticCurveTo(vx + a * 4, vy + b * 4, vx + a * 22, vy + b * 8);
				}
			}, '#d4343c');
	}
	const t = new CanvasTexture(c);
	t.colorSpace = SRGBColorSpace;
	t.anisotropy = 8;
	cache.set(key, t);
	return t;
}
