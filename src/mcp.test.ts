import { SEARCH_TOOL } from "./mcp";
import { OMNISEARCH_PLUGIN_ID } from "./omnisearchSource";
import { makeResult } from "./testing/fakeOmnisearch";
import { callTool, errorText, findTool } from "./testing/mcpTools";
import { setUpExtension } from "./testing/setUpExtension";

describe("the omnisearch_search tool", () => {
	test("is read-only and states all four hints", () => {
		const { host } = setUpExtension();

		expect(findTool(host, SEARCH_TOOL).annotations).toEqual({
			readOnlyHint: true,
			destructiveHint: false,
			idempotentHint: true,
			openWorldHint: false,
		});
		expect(Object.keys(findTool(host, SEARCH_TOOL).inputSchema ?? {})).toEqual([
			"query",
			"limit",
		]);
	});

	test("returns the results as pretty-printed JSON", async () => {
		const { host, omnisearch } = setUpExtension();
		omnisearch.results = [makeResult(), makeResult({ path: "Other.md" })];

		const { result, body } = await callTool(host, SEARCH_TOOL, { query: "tomato", limit: 1 });

		expect(result.isError).toBeUndefined();
		expect(result.content[0]).toMatchObject({ text: expect.stringContaining('\n  "query"') });
		expect(body).toMatchObject({
			query: "tomato",
			total: 2,
			results: [{ path: "Notes/Garden.md" }],
		});
	});

	test("reports a recoverable failure as an isError result", async () => {
		const { host, omnisearch } = setUpExtension();
		omnisearch.indexed = false;

		const { result } = await callTool(host, SEARCH_TOOL, { query: "x" });

		expect(result.isError).toBe(true);
		expect(errorText(result)).toBe("Omnisearch is still indexing the vault.");
	});

	test("reports a missing Omnisearch as an isError result", async () => {
		const { app, host } = setUpExtension();
		delete app.plugins.plugins[OMNISEARCH_PLUGIN_ID];

		const { result } = await callTool(host, SEARCH_TOOL, { query: "x" });

		expect(errorText(result)).toBe("The Omnisearch plugin is not enabled.");
	});
});
