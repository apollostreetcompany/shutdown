# State pages and evidence

Build pages on the server with `stateView(code, locale)` from `src/lib/data/state-view.ts`. Use `states` for the directory. Pass `guideView(view)` to the sales island. In client components, use type-only imports for `StateView` and `GuideView`. Import `money` from `src/lib/data/money.ts` for a numeric fee. A null amount means the fee is unpublished.

The public registry supports two shapes.

- Legacy rows have numeric fees. They return a collection notice, null verification date, no verified filings and no calculator traps.
- A `WaveState` has `schemaVersion: 2`. Use `filings[entity].fee` for the basis and evidence ID, `filings[entity].taxGate` for that entity's tax condition, and `expedite` for tiers. The old `entities` projection retains numeric fees for existing pages. Avoid using a state-wide tax flag to describe individual v2 entities. `sources` on the view contains public citation summaries. The oldest verified fact supplies the date.

## Import

1. Place a complete record under `var/research/wave1/<CODE>/packet.json` with snapshots under its `raw/` directory. Keep evidence outside Git. Provide each source's agency, title, URL, HTTP status, timezone-aware retrieval timestamp, hash, verbatim quote, and `coversFields` with full dotted paths such as `entities.llc.fee.amount` and `stateTraps.0.deadline`. A source may use `sourceSnapshotId` for SHA-256 and `rawPath` for the local snapshot. Only the basename is retained. PDF verification requires `pdftotext` on PATH.
2. Run `node scripts/import-wave1-states.mjs CA DE` for a dry run. Omit codes to check the entire first wave. Complete the missing facts and their translations before importing. The importer does not adopt old research to fill gaps. Disputes must be absent or empty. For derived amounts, supply `derived.formula` matching the trap formula and `derived.inputs` mapping its input names to numbers. The verifier accepts arithmetic only.
3. Review facts in context, including agency authority, quoted fee rows and calculation assumptions. A matching substring alone does not prove a filing rule. Use `--write` for reviewed packets only. Check the state and registry diff together. Keep paid material outside these inputs.

## Checks

Run `npm run validate`, `npm run build`, then `python3 scripts/lint_shutdown_content.py`. This also runs the sitemap and Worker checks. The public diff defaults to the main merge base or accepts a base revision in `SA_BASE`. Legacy research and the pending print design are audited separately. V2 records require snapshots, a print route outside the sitemap, and print styles. A checkout without the private snapshots will fail verification for v2 rows. Arrange private verification before publishing v2 data.

`python3 tests/wave-import.py` exercises the importer in a temporary directory. For the separate browser check, serve the build with `wrangler pages dev dist --port 4198` and run `node tests/viewport.mjs` with Chrome and Playwright available. The browser checks the local 404 responses, guide links with JavaScript disabled, and overflow at both widths. Payment, fulfillment, print review, and the manual spot checks for DE, CA, TX, NY and FL remain separate from these automated checks.
