import type { OmnisearchMatch, OmnisearchResult } from "./omnisearchSource";

export interface SearchResultDto {
	path: string;
	basename: string;
	score: number;
	foundWords: string[];
	matches: OmnisearchMatch[];
	excerpt: string;
}

export function toSearchResultDto(result: OmnisearchResult): SearchResultDto {
	return {
		path: result.path,
		basename: result.basename,
		score: result.score,
		foundWords: [...result.foundWords],
		matches: result.matches.map(({ match, offset }) => ({ match, offset })),
		excerpt: plainExcerpt(result.excerpt),
	};
}

/** Omnisearch escapes its excerpts for HTML, the inverse of which is plain text. */
export function plainExcerpt(html: string): string {
	return html
		.replace(/<br\s*\/?>/g, "\n")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&quot;/g, '"')
		.replace(/&#0*39;/g, "'")
		.replace(/&amp;/g, "&");
}
