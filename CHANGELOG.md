# Changelog

## 1.1.1

- The plugin is renamed **Local REST API + Omnisearch**, as the community plugin directory accepts
  no colon in a name. The id stays `local-rest-api-omnisearch`, so an installed copy keeps its
  settings.
- Release assets carry GitHub artifact attestations. Check one with
  `gh attestation verify main.js -R HighPriest/obsidian-local-rest-api-omnisearch`.
- Fix from the Obsidian review: the search route handler returns nothing to Express and handles
  its own promise.
- zod stays at 3.25.76, despite advisory GHSA-mrhx-c7xc-m3w5. Local REST API declares zod
  `^3.25.76` as a peer dependency: it wraps an extension's MCP tool fields in its own zod 3
  `z.object` and converts them with `zod-to-json-schema`, which reads zod 3 only, so zod 4 schemas
  would reach MCP clients empty. The advisory concerns zod 4's `$ZodArray`, which the zod 3 API
  doesn't use.
