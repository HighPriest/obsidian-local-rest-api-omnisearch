import type { OmnisearchSource } from "./omnisearchSource";
import { SearchApiError, SearchErrorCode } from "./searchApiError";
import { parseSearchInput } from "./searchInput";
import { type SearchResultDto, toSearchResultDto } from "./searchResultDto";

const INDEXING_RETRY_AFTER_SECONDS = 5;

export interface SearchResponse {
	query: string;
	total: number;
	results: SearchResultDto[];
}

/** Used by both the REST route and the MCP tool. */
export async function searchNotes(
	source: OmnisearchSource,
	input: unknown,
): Promise<SearchResponse> {
	const { query, limit } = parseSearchInput(input);
	ensureReady(source);
	const results = await source.search(query);
	return {
		query,
		total: results.length,
		results: results.slice(0, limit).map(toSearchResultDto),
	};
}

function ensureReady(source: OmnisearchSource): void {
	const state = source.state();
	if (state === "unavailable") {
		throw new SearchApiError(
			SearchErrorCode.OmnisearchUnavailable,
			"The Omnisearch plugin is not enabled.",
		);
	}
	if (state === "indexing") {
		throw new SearchApiError(
			SearchErrorCode.OmnisearchIndexing,
			"Omnisearch is still indexing the vault.",
			INDEXING_RETRY_AFTER_SECONDS,
		);
	}
}
