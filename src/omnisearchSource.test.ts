import { App } from "obsidian";

import {
	OMNISEARCH_PLUGIN_ID,
	OmnisearchSource,
	OmnisearchUnavailableError,
} from "./omnisearchSource";
import { FakeOmnisearch, makeResult } from "./testing/fakeOmnisearch";

function setUp(): { app: App; omnisearch: FakeOmnisearch; source: OmnisearchSource } {
	const app = new App();
	const omnisearch = new FakeOmnisearch();
	omnisearch.install(app);
	return { app, omnisearch, source: new OmnisearchSource(app) };
}

describe("OmnisearchSource.state", () => {
	test("is unavailable when Omnisearch is not loaded", () => {
		expect(new OmnisearchSource(new App()).state()).toBe("unavailable");
	});

	test("is unavailable when Omnisearch has no API with the members it needs", () => {
		const app = new App();
		app.plugins.plugins[OMNISEARCH_PLUGIN_ID] = { api: { search: async () => [] } };

		expect(new OmnisearchSource(app).state()).toBe("unavailable");
	});

	test("is ready once Omnisearch has indexed the vault", () => {
		expect(setUp().source.state()).toBe("ready");
	});

	test("is indexing until Omnisearch calls back", () => {
		const { omnisearch, source } = setUp();
		omnisearch.indexed = false;

		expect(source.state()).toBe("indexing");
		omnisearch.finishIndexing();
		expect(source.state()).toBe("ready");
	});

	test("watches a reloaded Omnisearch afresh", () => {
		const { app, source } = setUp();
		source.state();

		const reloaded = new FakeOmnisearch();
		reloaded.indexed = false;
		reloaded.install(app);

		expect(source.state()).toBe("indexing");
	});

	test("registers one indexing listener, and removes it when disposed", () => {
		const { omnisearch, source } = setUp();

		source.state();
		source.state();
		expect(omnisearch.listenerCount).toBe(1);

		source.dispose();
		expect(omnisearch.listenerCount).toBe(0);
	});
});

describe("OmnisearchSource.search", () => {
	test("passes the query to Omnisearch and returns its results", async () => {
		const { omnisearch, source } = setUp();
		omnisearch.results = [makeResult()];

		expect(await source.search("tomato")).toEqual([makeResult()]);
		expect(omnisearch.queries).toEqual(["tomato"]);
	});

	test("throws OmnisearchUnavailableError when Omnisearch is not loaded", async () => {
		await expect(new OmnisearchSource(new App()).search("x")).rejects.toThrow(
			OmnisearchUnavailableError,
		);
	});
});
