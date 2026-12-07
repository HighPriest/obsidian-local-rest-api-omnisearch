import type {
	LocalRestApiPublicApi,
	OpenApiDescription,
	OpenApiObject,
} from "obsidian-local-rest-api";

import { SEARCH_PATH } from "./routes";
import { DEFAULT_LIMIT, MAX_LIMIT, QUERY_DESCRIPTION } from "./searchInput";
import { MAX_MATCHES } from "./searchResultDto";

export const OMNISEARCH_TAG = "Omnisearch";

function schemaRef(name: string): OpenApiObject {
	return { $ref: `#/components/schemas/${name}` };
}

function errorResponse(description: string): OpenApiObject {
	return { description, content: { "application/json": { schema: schemaRef("Error") } } };
}

const searchResult: OpenApiObject = {
	type: "object",
	required: ["path", "basename", "score", "foundWords", "matches", "matchCount", "excerpt"],
	properties: {
		path: { type: "string", description: "Vault path of the file." },
		basename: { type: "string", description: "File name without its extension." },
		score: { type: "number", description: "Omnisearch's relevance score; higher is better." },
		foundWords: {
			type: "array",
			items: { type: "string" },
			description: "The query words found in the file.",
		},
		matches: {
			type: "array",
			maxItems: MAX_MATCHES,
			description: `The first ${MAX_MATCHES} matches, in Omnisearch's order, best first.`,
			items: {
				type: "object",
				required: ["match", "offset"],
				properties: {
					match: { type: "string" },
					offset: { type: "integer", description: "Character offset in the file." },
				},
			},
		},
		matchCount: { type: "integer", description: "All matches in the file, before the cap." },
		excerpt: {
			type: "string",
			description: "Plain text around the best match, up to about 400 characters.",
		},
	},
};

export const OMNISEARCH_OPENAPI: OpenApiDescription = {
	paths: {
		[SEARCH_PATH]: {
			get: {
				tags: [OMNISEARCH_TAG],
				summary: "Search the vault with Omnisearch.",
				parameters: [
					{
						name: "query",
						in: "query",
						required: true,
						description: QUERY_DESCRIPTION,
						schema: { type: "string", minLength: 1 },
					},
					{
						name: "limit",
						in: "query",
						required: false,
						description: "Most results to return, best first.",
						schema: {
							type: "integer",
							minimum: 1,
							maximum: MAX_LIMIT,
							default: DEFAULT_LIMIT,
						},
					},
				],
				responses: {
					"200": {
						description: "Results, best first.",
						content: {
							"application/json": { schema: schemaRef("OmnisearchResponse") },
						},
					},
					"400": errorResponse("`40040`: `query` is missing, or a parameter is invalid."),
					"503": {
						...errorResponse(
							"`50340`: the Omnisearch plugin is not enabled. " +
								"`50341`: Omnisearch is still indexing the vault; " +
								"retry after `Retry-After` seconds.",
						),
						headers: {
							"Retry-After": {
								description: "Seconds to wait before retrying, sent with `50341`.",
								schema: { type: "integer" },
							},
						},
					},
				},
			},
		},
	},
	components: {
		schemas: {
			OmnisearchResult: searchResult,
			OmnisearchResponse: {
				type: "object",
				required: ["query", "total", "results"],
				properties: {
					query: { type: "string" },
					total: { type: "integer", description: "Results found, before `limit`." },
					results: { type: "array", items: schemaRef("OmnisearchResult") },
				},
			},
		},
	},
	tags: [
		{
			name: OMNISEARCH_TAG,
			description:
				"Full-text search with the Omnisearch plugin; `state` in `GET /` tells whether " +
				"it is ready.",
		},
	],
};

/** The route works without its description, so a name another extension took only warns. */
export function registerOpenApi(api: LocalRestApiPublicApi): void {
	try {
		api.addOpenApiDescription(OMNISEARCH_OPENAPI);
	} catch (error) {
		console.warn(
			"Local REST API + Omnisearch could not publish its OpenAPI description.",
			error,
		);
	}
}
