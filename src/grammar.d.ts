declare module '*.grammar' {
	import type { LRParser } from '@lezer/lr';
	const parser: LRParser;
	export { parser };
}
