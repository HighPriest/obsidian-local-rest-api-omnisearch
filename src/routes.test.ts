import { App } from "obsidian";
import request from "supertest";

import { OMNISEARCH_PLUGIN_ID } from "./omnisearchSource";
import { SEARCH_PATH } from "./routes";
import { API_KEY, type FakeHost } from "./testing/fakeHost";
import { makeResult } from "./testing/fakeOmnisearch";
import { setUpExtension } from "./testing/setUpExtension";

function search(host: FakeHost, query: Record<string, string>): request.Test {
	return request(host.server)
		.get(SEARCH_PATH)
		.query(query)
		.set("Authorization", `Bearer ${API_KEY}`);
}

function removeOmnisearch(app: App): void {
	delete app.plugins.plugins[OMNISEARCH_PLUGIN_ID];
}

describe("GET /omnisearch/", () => {
	test("answers Omnisearch's results with plain-text excerpts", async () => {
		const { host, omnisearch } = setUpExtension();
		omnisearch.results = [makeResult({ excerpt: "Salt &amp; pepper<br>tomato" })];

		const response = await search(host, { query: "tomato" });

		expect(response.status).toBe(200);
		expect(omnisearch.queries).toEqual(["tomato"]);
		expect(response.body).toEqual({
			query: "tomato",
			total: 1,
			results: [
				{
					path: "Notes/Garden.md",
					basename: "Garden",
					score: 12.5,
					foundWords: ["tomato"],
					matches: [{ match: "tomato", offset: 42 }],
					matchCount: 1,
					excerpt: "Salt & pepper\ntomato",
				},
			],
		});
	});

	test("returns the 10 best results by default, and counts all of them", async () => {
		const { host, omnisearch } = setUpExtension();
		omnisearch.results = Array.from({ length: 15 }, (_, index) =>
			makeResult({ path: `Note ${index}.md` }),
		);

		const response = await search(host, { query: "note" });

		expect(response.body.total).toBe(15);
		expect(response.body.results.map((result: { path: string }) => result.path)).toEqual(
			Array.from({ length: 10 }, (_, index) => `Note ${index}.md`),
		);
	});

	test("returns at most `limit` results", async () => {
		const { host, omnisearch } = setUpExtension();
		omnisearch.results = [makeResult(), makeResult(), makeResult()];

		const response = await search(host, { query: "x", limit: "2" });

		expect(response.body.results).toHaveLength(2);
	});

	test.each([
		["no query", {}],
		["a blank query", { query: "  " }],
		["a limit above 100", { query: "x", limit: "101" }],
		["a limit that is not a number", { query: "x", limit: "many" }],
		["an unknown parameter", { query: "x", colour: "red" }],
	])("answers 400 InvalidQuery for %s", async (_description, query) => {
		const { host, omnisearch } = setUpExtension();

		const response = await search(host, query);

		expect(response.status).toBe(400);
		expect(response.body).toEqual({ message: expect.any(String), errorCode: 40040 });
		expect(omnisearch.queries).toEqual([]);
	});

	test("answers 503 OmnisearchUnavailable when Omnisearch is not enabled", async () => {
		const { app, host } = setUpExtension();
		removeOmnisearch(app);

		const response = await search(host, { query: "x" });

		expect(response.status).toBe(503);
		expect(response.body.errorCode).toBe(50340);
	});

	test("answers 503 OmnisearchIndexing with Retry-After while Omnisearch indexes", async () => {
		const { host, omnisearch } = setUpExtension();
		omnisearch.indexed = false;

		const response = await search(host, { query: "x" });

		expect(response.status).toBe(503);
		expect(response.body.errorCode).toBe(50341);
		expect(response.headers["retry-after"]).toBe("5");
		expect(omnisearch.queries).toEqual([]);
	});

	test("needs the API key", async () => {
		const { host } = setUpExtension();

		const response = await request(host.server).get(SEARCH_PATH).query({ query: "x" });

		expect(response.status).toBe(401);
	});
});
