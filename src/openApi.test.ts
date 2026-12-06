import { App } from "obsidian";

import { OMNISEARCH_OPENAPI, registerOpenApi } from "./openApi";
import { SEARCH_PATH } from "./routes";
import { SearchErrorCode } from "./searchApiError";
import { searchInputShape } from "./searchInput";
import { toSearchResultDto } from "./searchResultDto";
import { FakeHost } from "./testing/fakeHost";
import { makeResult } from "./testing/fakeOmnisearch";

/** Schemas the host's own spec provides, which the description may reference. */
const HOST_SCHEMAS = new Set(["Error"]);

type Json = Record<string, unknown>;

function collectRefs(value: unknown): string[] {
	if (Array.isArray(value)) return value.flatMap(collectRefs);
	if (typeof value !== "object" || value === null) return [];
	return Object.entries(value).flatMap(([key, entry]) =>
		key === "$ref" && typeof entry === "string" ? [entry] : collectRefs(entry),
	);
}

describe("OMNISEARCH_OPENAPI", () => {
	test("documents the search route with every parameter it accepts", () => {
		const operation = OMNISEARCH_OPENAPI.paths?.[SEARCH_PATH]?.get as Json;
		const names = (operation.parameters as Json[]).map((parameter) => parameter.name);

		expect(names).toEqual(Object.keys(searchInputShape));
	});

	test("documents every field of a search result, all of them required", () => {
		const schema = OMNISEARCH_OPENAPI.components?.schemas?.OmnisearchResult ?? {};
		const fields = Object.keys(toSearchResultDto(makeResult())).sort();

		expect(Object.keys(schema.properties as Json).sort()).toEqual(fields);
		expect([...(schema.required as string[])].sort()).toEqual(fields);
	});

	test("resolves every $ref to one of its own schemas or the host's", () => {
		const schemas = OMNISEARCH_OPENAPI.components?.schemas ?? {};
		for (const ref of collectRefs(OMNISEARCH_OPENAPI)) {
			const name = ref.replace("#/components/schemas/", "");
			expect(HOST_SCHEMAS.has(name) || name in schemas).toBe(true);
		}
	});

	test("names every error code the extension can answer with", () => {
		const text = JSON.stringify(OMNISEARCH_OPENAPI);
		const codes = Object.values(SearchErrorCode).filter((code) => typeof code === "number");

		for (const code of codes) expect(text).toContain(String(code));
	});
});

describe("registerOpenApi", () => {
	test("hands the description to the host", () => {
		const host = new FakeHost(new App());

		registerOpenApi(host.api);

		expect(host.openApiDescriptions).toEqual([OMNISEARCH_OPENAPI]);
	});

	test("warns and carries on when the host refuses the description", () => {
		const host = new FakeHost(new App());
		host.openApiError = new Error('OpenAPI path "/omnisearch/" is already described.');
		const warn = jest.spyOn(console, "warn").mockImplementation(() => undefined);

		expect(() => registerOpenApi(host.api)).not.toThrow();
		expect(warn).toHaveBeenCalledWith(expect.any(String), host.openApiError);
		warn.mockRestore();
	});
});
