# Local REST API + Omnisearch

An Obsidian plugin that adds [Omnisearch](https://github.com/scambier/obsidian-omnisearch) search
to [Local REST API with MCP](https://github.com/coddingtonbear/obsidian-local-rest-api), as a REST
route and an MCP tool.

It calls Omnisearch's JavaScript API inside Obsidian, so Omnisearch's own HTTP server is not
needed and can stay off. Results are Omnisearch's: ranked by relevance, tolerant of typos, and
including PDFs and other files when Omnisearch is set to index them.

## Requirements

| Needs | Version |
|---|---|
| Obsidian (desktop) | 1.13.1 or later |
| Local REST API with MCP | 5.4.0 or later (extension API 4) |
| Omnisearch | Enabled. Developed against 1.32. |

If the installed Local REST API is too old, a notice says which version to update to.

## Install

1. From the latest [release](../../releases), download `local-rest-api-omnisearch-<version>.zip`.
2. Extract it into `<vault>/.obsidian/plugins/`. It holds the `local-rest-api-omnisearch` folder.
3. In Obsidian, reload plugins and enable **Local REST API + Omnisearch**.

The release also carries `main.js` and `manifest.json` on their own, for installers such as
BRAT, or to copy into `<vault>/.obsidian/plugins/local-rest-api-omnisearch/` by hand.

## Query syntax

Queries use Omnisearch's syntax:

| Write | Finds |
|---|---|
| `garden tomato` | Files with these words, best matches first |
| `"exact phrase"` | Files with the phrase as written |
| `-word` | Leaves out files that contain the word |
| `#tag` | Files with the tag |
| `ext:pdf` | Only files with this extension |
| `path:"Some folder"` | Only files whose path contains the text |

## REST API

The route needs the host's API key.

```sh
curl -H "Authorization: Bearer <your API key>" \
  "https://127.0.0.1:27124/omnisearch/?query=garden%20tomato&limit=5"
```

| Parameter | Meaning |
|---|---|
| `query` | The search, required |
| `limit` | Most results to return, best first; 1–100, default 10 |

The response:

```json
{
  "query": "garden tomato",
  "total": 23,
  "results": [
    {
      "path": "Notes/Garden.md",
      "basename": "Garden",
      "score": 41.2,
      "foundWords": ["garden", "tomato"],
      "matches": [{ "match": "tomato", "offset": 318 }],
      "matchCount": 1,
      "excerpt": "…plant the tomato seedlings after the last frost…"
    }
  ]
}
```

`total` counts every result before `limit`. `matches` holds at most the first 10 matches, best
first, and `matchCount` counts all of them. `excerpt` is plain text around the best match. The
route is documented in the host's OpenAPI spec (`/openapi.yaml`) under the **Omnisearch** tag.

## MCP tool

`omnisearch_search` appears on the host's MCP endpoint (`/mcp/`). It takes `query` and `limit`
and returns the same JSON as the REST route. It is read-only. A failed search returns an
`isError` result whose text says what went wrong.

## State

An authenticated `GET /` on the host includes this plugin's state under
`state["local-rest-api-omnisearch"]`:

```json
{ "version": "1.1.0", "omnisearch": "ready" }
```

`omnisearch` is `unavailable` (Omnisearch is not enabled), `indexing` (searches answer `503`
until it finishes) or `ready`.

## Errors

Errors use the host's format: `{ "message": "…", "errorCode": 50341 }`. The HTTP status is the
error code divided by 100.

| Code | Meaning |
|---|---|
| 40040 | `query` is missing, or a parameter is invalid |
| 50340 | The Omnisearch plugin is not enabled |
| 50341 | Omnisearch is still indexing the vault; retry after `Retry-After` seconds |

## Development

Needs Node 22 or later.

```sh
npm install
npm test              # jest
npm run build         # typecheck and bundle main.js
npm run format:check  # Prettier
```

To copy the build into a development vault, set `OBSIDIAN_VAULT`, or write the vault folder into
`.local/vault-path`, then run `npm run deploy`.

To release, run `npm version <patch|minor|major>`, which updates `manifest.json` and
`versions.json`, then `git push --follow-tags`. The release workflow tests and builds the tagged
commit, then drafts a GitHub release with the plugin folder zipped, `main.js` and
`manifest.json`.

## License

MIT
