import type { App } from "obsidian";

export const OMNISEARCH_PLUGIN_ID = "omnisearch";

export interface OmnisearchMatch {
	match: string;
	offset: number;
}

/** One result of Omnisearch's `search`; `excerpt` is HTML-escaped, with `<br>` for line breaks. */
export interface OmnisearchResult {
	score: number;
	vault: string;
	path: string;
	basename: string;
	foundWords: string[];
	matches: OmnisearchMatch[];
	excerpt: string;
}

interface OmnisearchApi {
	search(query: string): Promise<OmnisearchResult[]>;
	registerOnIndexed(callback: () => void): void;
	unregisterOnIndexed(callback: () => void): void;
}

export type OmnisearchState = "unavailable" | "indexing" | "ready";

export class OmnisearchUnavailableError extends Error {
	constructor() {
		super("The Omnisearch plugin is not enabled.");
		this.name = "OmnisearchUnavailableError";
	}
}

interface IndexWatch {
	api: OmnisearchApi;
	onIndexed: () => void;
}

/**
 * Wraps the API Omnisearch puts on its plugin object. Omnisearch reports indexing only through
 * a callback, which it calls at once when indexing has already finished.
 */
export class OmnisearchSource {
	private watch: IndexWatch | undefined;
	private indexedApi: OmnisearchApi | undefined;

	constructor(private app: App) {}

	state(): OmnisearchState {
		const api = this.findApi();
		if (!api) return "unavailable";
		this.watchIndexing(api);
		return this.indexedApi === api ? "ready" : "indexing";
	}

	async search(query: string): Promise<OmnisearchResult[]> {
		const api = this.findApi();
		if (!api) throw new OmnisearchUnavailableError();
		return api.search(query);
	}

	dispose(): void {
		this.watch?.api.unregisterOnIndexed(this.watch.onIndexed);
		this.watch = undefined;
	}

	/** A reloaded Omnisearch brings a new API object, whose indexing must be watched afresh. */
	private watchIndexing(api: OmnisearchApi): void {
		if (this.watch?.api === api) return;
		this.dispose();
		const onIndexed = () => {
			this.indexedApi = api;
		};
		this.watch = { api, onIndexed };
		api.registerOnIndexed(onIndexed);
	}

	private findApi(): OmnisearchApi | undefined {
		const plugin = this.app.plugins.plugins[OMNISEARCH_PLUGIN_ID];
		const api = isRecord(plugin) ? plugin.api : undefined;
		return isOmnisearchApi(api) ? api : undefined;
	}
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === "object" && value !== null;
}

function isOmnisearchApi(value: unknown): value is OmnisearchApi {
	return (
		isRecord(value) &&
		typeof value.search === "function" &&
		typeof value.registerOnIndexed === "function" &&
		typeof value.unregisterOnIndexed === "function"
	);
}
