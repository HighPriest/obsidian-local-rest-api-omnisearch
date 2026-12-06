import type { App } from "obsidian";

import { OMNISEARCH_PLUGIN_ID, type OmnisearchResult } from "../omnisearchSource";

export function makeResult(overrides: Partial<OmnisearchResult> = {}): OmnisearchResult {
	return {
		score: 12.5,
		vault: "Vault",
		path: "Notes/Garden.md",
		basename: "Garden",
		foundWords: ["tomato"],
		matches: [{ match: "tomato", offset: 42 }],
		excerpt: "Plant the tomato seedlings",
		...overrides,
	};
}

/** Mirrors the API Omnisearch puts on its plugin object, `plugins.omnisearch.api`. */
export class FakeOmnisearch {
	results: OmnisearchResult[] = [];
	queries: string[] = [];
	indexed = true;
	private onIndexedCallbacks: (() => void)[] = [];

	readonly api = {
		search: async (query: string): Promise<OmnisearchResult[]> => {
			this.queries.push(query);
			return this.results;
		},
		registerOnIndexed: (callback: () => void): void => {
			this.onIndexedCallbacks.push(callback);
			if (this.indexed) callback();
		},
		unregisterOnIndexed: (callback: () => void): void => {
			this.onIndexedCallbacks = this.onIndexedCallbacks.filter((other) => other !== callback);
		},
	};

	get listenerCount(): number {
		return this.onIndexedCallbacks.length;
	}

	finishIndexing(): void {
		this.indexed = true;
		this.onIndexedCallbacks.forEach((callback) => callback());
	}

	install(app: App): void {
		app.plugins.plugins[OMNISEARCH_PLUGIN_ID] = { api: this.api };
	}
}
