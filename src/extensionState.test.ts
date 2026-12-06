import { App } from "obsidian";

import { registerState } from "./extensionState";
import { OmnisearchSource } from "./omnisearchSource";
import { FakeHost } from "./testing/fakeHost";
import { FakeOmnisearch } from "./testing/fakeOmnisearch";

describe("registerState", () => {
	test("publishes the version and whether Omnisearch is ready", async () => {
		const app = new App();
		const omnisearch = new FakeOmnisearch();
		omnisearch.indexed = false;
		omnisearch.install(app);
		const host = new FakeHost(app);

		registerState(host.api, new OmnisearchSource(app), "1.2.3");
		const [state] = host.states;

		expect(state.schema).toMatchObject({ type: "object" });
		expect(await state.read()).toEqual({ version: "1.2.3", omnisearch: "indexing" });
		omnisearch.finishIndexing();
		expect(await state.read()).toEqual({ version: "1.2.3", omnisearch: "ready" });
	});
});
