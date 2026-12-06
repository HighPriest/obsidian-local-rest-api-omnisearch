import type { LocalRestApiPublicApi, McpToolResult } from "obsidian-local-rest-api";

import type { OmnisearchSource } from "./omnisearchSource";
import { asSearchApiError } from "./searchApiError";
import { searchInputShape } from "./searchInput";
import { searchNotes } from "./searchNotes";

export const SEARCH_TOOL = "omnisearch_search";

export function registerMcp(api: LocalRestApiPublicApi, source: OmnisearchSource): void {
	api.addMcpTool({
		name: SEARCH_TOOL,
		title: "Search notes with Omnisearch",
		description:
			"Full-text search across the vault with Omnisearch, ranked by relevance and tolerant " +
			"of typos. Also finds text in PDFs and other files when Omnisearch indexes them. " +
			"Returns paths, scores, matched words and an excerpt around the best match; read a " +
			"note with vault_read for its full text.",
		inputSchema: searchInputShape,
		annotations: {
			readOnlyHint: true,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false,
		},
		callback: (args) => runSearch(source, args),
	});
}

async function runSearch(source: OmnisearchSource, args: unknown): Promise<McpToolResult> {
	try {
		const response = await searchNotes(source, args);
		return { content: [{ type: "text", text: JSON.stringify(response, null, 2) }] };
	} catch (error) {
		const apiError = asSearchApiError(error);
		if (!apiError) throw error;
		return { isError: true, content: [{ type: "text", text: apiError.message }] };
	}
}
