import { App } from "obsidian";

import { registerMcp } from "../mcp";
import { OmnisearchSource } from "../omnisearchSource";
import { registerRoutes } from "../routes";
import { FakeHost } from "./fakeHost";
import { FakeOmnisearch } from "./fakeOmnisearch";

export interface Extension {
	app: App;
	host: FakeHost;
	omnisearch: FakeOmnisearch;
	source: OmnisearchSource;
}

/** The route and tool registered on a fake host, over a fake Omnisearch that has indexed. */
export function setUpExtension(): Extension {
	const app = new App();
	const omnisearch = new FakeOmnisearch();
	omnisearch.install(app);
	const host = new FakeHost(app);
	const source = new OmnisearchSource(app);
	registerRoutes(host.api, source);
	registerMcp(host.api, source);
	return { app, host, omnisearch, source };
}
