import { App, Notice, type PluginManifest } from "obsidian";

import LocalRestApiOmnisearchPlugin, { HOST_LOADED_EVENT } from "./main";
import { SEARCH_TOOL } from "./mcp";
import { OMNISEARCH_OPENAPI } from "./openApi";
import { SEARCH_PATH } from "./routes";
import { FakeHost } from "./testing/fakeHost";
import { FakeOmnisearch } from "./testing/fakeOmnisearch";

const MANIFEST: PluginManifest = {
	id: "local-rest-api-omnisearch",
	name: "Local REST API + Omnisearch",
	version: "0.1.0",
	minAppVersion: "1.13.1",
	description: "",
	author: "",
};

function shownNotices(): string[] {
	return (Notice as unknown as { shownMessages: string[] }).shownMessages;
}

function setUp(): { app: App; host: FakeHost; plugin: LocalRestApiOmnisearchPlugin } {
	shownNotices().length = 0;
	const app = new App();
	return {
		app,
		host: new FakeHost(app),
		plugin: new LocalRestApiOmnisearchPlugin(app, MANIFEST),
	};
}

describe("the plugin's lifecycle", () => {
	test("registers its route, tool, description and state when the host is loaded", async () => {
		const { host, plugin } = setUp();
		host.install();

		await plugin.onload();

		expect(host.routePaths).toEqual([SEARCH_PATH]);
		expect(host.tools.map((tool) => tool.name)).toEqual([SEARCH_TOOL]);
		expect(host.openApiDescriptions).toEqual([OMNISEARCH_OPENAPI]);
		expect(await host.states[0].read()).toEqual({
			version: MANIFEST.version,
			omnisearch: "unavailable",
		});
	});

	test("waits for the host when the host loads later", async () => {
		const { app, host, plugin } = setUp();

		await plugin.onload();
		expect(host.routePaths).toEqual([]);

		host.install();
		app.workspace.trigger(HOST_LOADED_EVENT);

		expect(host.routePaths).toEqual([SEARCH_PATH]);
	});

	test("unregisters before registering again when the host reloads", async () => {
		const { app, host, plugin } = setUp();
		host.install();
		await plugin.onload();

		app.workspace.trigger(HOST_LOADED_EVENT);

		expect(host.unregisterCalls).toBe(1);
	});

	test("unregisters once, and stops watching Omnisearch, when it is unloaded", async () => {
		const { app, host, plugin } = setUp();
		const omnisearch = new FakeOmnisearch();
		omnisearch.install(app);
		host.install();
		await plugin.onload();
		await host.states[0].read();
		expect(omnisearch.listenerCount).toBe(1);

		plugin.onunload();
		plugin.onunload();

		expect(host.unregisterCalls).toBe(1);
		expect(omnisearch.listenerCount).toBe(0);
	});

	test("shows a notice instead of registering with a host that is too old", async () => {
		const { host, plugin } = setUp();
		host.apiVersion = 3;
		host.install();

		await plugin.onload();

		expect(host.routePaths).toEqual([]);
		expect(shownNotices()).toEqual([
			expect.stringMatching(
				/needs extension API version 4.*Update Local REST API to 5\.4\.0 or later/s,
			),
		]);
	});
});
