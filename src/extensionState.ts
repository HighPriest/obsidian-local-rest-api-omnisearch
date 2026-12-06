import type { LocalRestApiPublicApi, OpenApiObject } from "obsidian-local-rest-api";

import type { OmnisearchSource, OmnisearchState } from "./omnisearchSource";

export interface StateDefinition {
	description: string;
	schema?: OpenApiObject;
	read: () => unknown;
}

/** Extension API 4 (Local REST API 5.4.0) added `addState`; npm's types stop at API 3. */
export interface HostWithState extends LocalRestApiPublicApi {
	addState(definition: StateDefinition): void;
}

export interface ExtensionState {
	version: string;
	omnisearch: OmnisearchState;
}

const STATE_SCHEMA: OpenApiObject = {
	type: "object",
	properties: {
		version: { type: "string", description: "The installed version of this extension." },
		omnisearch: {
			type: "string",
			enum: ["unavailable", "indexing", "ready"],
			description:
				"`unavailable`: the Omnisearch plugin is not enabled. `indexing`: it is still " +
				"indexing the vault, and searches answer 503. `ready`: searches work.",
		},
	},
	required: ["version", "omnisearch"],
};

export function registerState(api: HostWithState, source: OmnisearchSource, version: string): void {
	api.addState({
		description: "Whether Omnisearch is ready to search.",
		schema: STATE_SCHEMA,
		read: (): ExtensionState => ({ version, omnisearch: source.state() }),
	});
}
