import type { NextFunction, Response } from "express";
import type { LocalRestApiPublicApi } from "obsidian-local-rest-api";

import type { OmnisearchSource } from "./omnisearchSource";
import { asSearchApiError } from "./searchApiError";
import { searchNotes } from "./searchNotes";

export const SEARCH_PATH = "/omnisearch/";

export function registerRoutes(api: LocalRestApiPublicApi, source: OmnisearchSource): void {
	api.addRoute(SEARCH_PATH).get((request, response, next) => {
		void searchNotes(source, request.query)
			.then((body) => {
				response.json(body);
			})
			.catch((error: unknown) => sendError(error, response, next));
	});
}

function sendError(error: unknown, response: Response, next: NextFunction): void {
	const apiError = asSearchApiError(error);
	if (!apiError) {
		next(error);
		return;
	}
	if (apiError.retryAfterSeconds !== undefined) {
		response.set("Retry-After", String(apiError.retryAfterSeconds));
	}
	response
		.status(apiError.status)
		.json({ message: apiError.message, errorCode: apiError.errorCode });
}
