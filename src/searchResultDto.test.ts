import { MAX_MATCHES, plainExcerpt, toSearchResultDto } from "./searchResultDto";
import { makeResult } from "./testing/fakeOmnisearch";

describe("plainExcerpt", () => {
	test("turns Omnisearch's HTML escapes and line breaks back into text", () => {
		expect(plainExcerpt("…a &lt;b&gt; &amp; &quot;c&quot; d&#039;s<br>next line…")).toBe(
			'…a <b> & "c" d\'s\nnext line…',
		);
	});

	test("unescapes &amp; last, so an escaped entity stays literal", () => {
		expect(plainExcerpt("&amp;lt;")).toBe("&lt;");
	});
});

describe("toSearchResultDto", () => {
	test("keeps the result's fields, drops the vault name and unescapes the excerpt", () => {
		const result = makeResult({ excerpt: "Tom &amp; Jerry" });

		expect(toSearchResultDto(result)).toEqual({
			path: "Notes/Garden.md",
			basename: "Garden",
			score: 12.5,
			foundWords: ["tomato"],
			matches: [{ match: "tomato", offset: 42 }],
			matchCount: 1,
			excerpt: "Tom & Jerry",
		});
	});

	test("keeps the first 10 matches in Omnisearch's order, and counts them all", () => {
		const matches = Array.from({ length: 42 }, (_, index) => ({
			match: "tomato",
			offset: index * 10,
		}));

		const dto = toSearchResultDto(makeResult({ matches }));

		expect(dto.matches).toEqual(matches.slice(0, MAX_MATCHES));
		expect(dto.matchCount).toBe(42);
	});
});
