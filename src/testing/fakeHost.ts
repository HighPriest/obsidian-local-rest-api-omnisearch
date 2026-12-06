/**
 * A stand-in for Obsidian Local REST API in unit tests.
 *
 * Routes are mounted on a real express app behind the same bearer-token check the host
 * applies, so tests can call them with supertest; every other registration is recorded.
 */
import express from "express";
import type { App } from "obsidian";
import type { McpToolDefinition, OpenApiDescription } from "obsidian-local-rest-api";

import type { HostWithState, StateDefinition } from "../extensionState";

export const API_KEY = "test-api-key";

const HOST_PLUGIN_ID = "obsidian-local-rest-api";

export class FakeHost {
	apiVersion = 4;
	routePaths: string[] = [];
	tools: McpToolDefinition[] = [];
	openApiDescriptions: OpenApiDescription[] = [];
	states: StateDefinition[] = [];
	/** Thrown by addOpenApiDescription, as the host does when a name is already taken. */
	openApiError: Error | undefined;
	unregisterCalls = 0;

	readonly server = express();
	private router = express.Router();

	constructor(private app: App) {
		this.server.use((request, response, next) => {
			if (request.get("Authorization") !== `Bearer ${API_KEY}`) {
				response.status(401).json({ message: "Unauthorized" });
				return;
			}
			next();
		});
		this.server.use(express.json({ strict: false }));
		this.server.use(this.router);
	}

	install(): void {
		this.app.plugins.enabledPlugins.add(HOST_PLUGIN_ID);
		this.app.plugins.plugins[HOST_PLUGIN_ID] = { getPublicApi: () => this.api };
	}

	get api(): HostWithState {
		return {
			apiVersion: this.apiVersion,
			addRoute: (path) => {
				this.routePaths.push(path);
				return this.router.route(path);
			},
			addMcpTool: (definition: McpToolDefinition | string) => {
				if (typeof definition === "string") {
					throw new Error("This plugin registers tools in the definition form.");
				}
				this.tools.push(definition);
			},
			addOpenApiDescription: (description) => {
				if (this.openApiError) throw this.openApiError;
				this.openApiDescriptions.push(description);
			},
			addState: (definition) => void this.states.push(definition),
			unregister: () => {
				this.unregisterCalls += 1;
			},
			addPublicRoute: notUsed,
			addVaultSubresource: notUsed,
			addMcpResource: notUsed,
			addMcpResourceTemplate: notUsed,
			addMcpPrompt: notUsed,
			addStreamableEvent: notUsed,
		};
	}
}

function notUsed(): never {
	throw new Error("This plugin does not use this part of the host API.");
}
