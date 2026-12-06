import { Notice, Plugin } from "obsidian";
import {
	ApiVersionUnsupportedError,
	getAPI,
	LOCAL_REST_API_PLUGIN_ID,
} from "obsidian-local-rest-api";

import { type HostWithState, registerState } from "./extensionState";
import { registerMcp } from "./mcp";
import { OmnisearchSource } from "./omnisearchSource";
import { registerOpenApi } from "./openApi";
import { registerRoutes } from "./routes";

export const REQUIRED_API_VERSION = 4;

/** The first Local REST API release known to provide `REQUIRED_API_VERSION`. */
export const MINIMUM_HOST_VERSION = "5.4.0";

export const HOST_LOADED_EVENT = "obsidian-local-rest-api:loaded";

export default class LocalRestApiOmnisearchPlugin extends Plugin {
	private api: HostWithState | undefined;
	private source: OmnisearchSource | undefined;

	async onload(): Promise<void> {
		if (this.app.plugins.enabledPlugins.has(LOCAL_REST_API_PLUGIN_ID)) {
			this.registerExtension();
		}
		this.registerEvent(
			this.app.workspace.on(HOST_LOADED_EVENT, () => this.registerExtension()),
		);
	}

	onunload(): void {
		this.unregisterExtension();
	}

	private registerExtension(): void {
		// The host returns the same handle until it is unregistered, and registering a
		// route twice on it would duplicate the route.
		this.unregisterExtension();

		const api = this.findApi();
		if (!api) return;
		this.api = api;
		this.source = new OmnisearchSource(this.app);

		registerRoutes(api, this.source);
		registerMcp(api, this.source);
		registerOpenApi(api);
		registerState(api, this.source, this.manifest.version);
	}

	private unregisterExtension(): void {
		this.api?.unregister();
		this.api = undefined;
		this.source?.dispose();
		this.source = undefined;
	}

	private findApi(): HostWithState | undefined {
		try {
			// getAPI has checked that the host implements REQUIRED_API_VERSION.
			return getAPI(this.app, this.manifest, REQUIRED_API_VERSION) as
				HostWithState | undefined;
		} catch (error) {
			if (!(error instanceof ApiVersionUnsupportedError)) throw error;
			new Notice(
				`${this.manifest.name} needs extension API version ${error.requestedVersion}, ` +
					`but the installed Local REST API provides ${error.availableVersion}. ` +
					`Update Local REST API to ${MINIMUM_HOST_VERSION} or later.`,
			);
			return undefined;
		}
	}
}
