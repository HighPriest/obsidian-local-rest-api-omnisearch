import { plainExcerpt, toSearchResultDto } from "./searchResultDto";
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
			excerpt: "Tom & Jerry",
		});
	});
});
