import { OmnisearchUnavailableError } from "./omnisearchSource";

/** The host's error code scheme: HTTP status × 100, plus a number in this extension's x4x block. */
export enum SearchErrorCode {
	InvalidQuery = 40040,
	OmnisearchUnavailable = 50340,
	OmnisearchIndexing = 50341,
}

export class SearchApiError extends Error {
	constructor(
		readonly errorCode: SearchErrorCode,
		message: string,
		readonly retryAfterSeconds?: number,
	) {
		super(message);
		this.name = "SearchApiError";
	}

	get status(): number {
		return Math.floor(this.errorCode / 100);
	}
}

export function asSearchApiError(error: unknown): SearchApiError | null {
	if (error instanceof SearchApiError) return error;
	if (error instanceof OmnisearchUnavailableError) {
		return new SearchApiError(SearchErrorCode.OmnisearchUnavailable, error.message);
	}
	return null;
}
