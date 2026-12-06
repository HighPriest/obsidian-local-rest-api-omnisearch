import { z } from "zod";

import { SearchApiError, SearchErrorCode } from "./searchApiError";

export const MAX_LIMIT = 100;
export const DEFAULT_LIMIT = 10;

export const QUERY_DESCRIPTION =
	'Omnisearch query: words, "exact phrases", -excluded words, #tags, ext:md to keep one ' +
	'file type, path:"Some folder" to keep paths containing that text.';

/** Shared by the REST query string and the MCP tool's arguments. */
export const searchInputShape = {
	query: z.string().trim().min(1).describe(QUERY_DESCRIPTION),
	limit: z.coerce
		.number()
		.int()
		.min(1)
		.max(MAX_LIMIT)
		.default(DEFAULT_LIMIT)
		.describe(`Most results to return, best first; 1-${MAX_LIMIT}, default ${DEFAULT_LIMIT}.`),
};

const searchInputSchema = z.object(searchInputShape).strict();

export type SearchInput = z.output<typeof searchInputSchema>;

export function parseSearchInput(input: unknown): SearchInput {
	const parsed = searchInputSchema.safeParse(input ?? {});
	if (parsed.success) return parsed.data;
	const problems = parsed.error.issues.map(
		(issue) => `${issue.path.length > 0 ? `${issue.path.join(".")}: ` : ""}${issue.message}`,
	);
	throw new SearchApiError(SearchErrorCode.InvalidQuery, problems.join("; "));
}
