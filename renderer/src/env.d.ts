declare const require: {context(dir: string, deep: boolean, re: RegExp): {keys(): string[]; (id: string): {SETS?: Record<string, import('./theme/kit').SetDef>; DETAILS?: Record<string, import('./theme/kit').DetailDef>; THUMBNAIL?: import('./theme/kit').ThumbDef}}};
declare module '*.wav' {
	const src: string;
	export default src;
}
