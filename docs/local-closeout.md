# City and county closing steps

The directory covers selected actions for the location and account named in each entry. A metropolitan area is a way to organize research. Filing authority comes from a city, county, district or other named provider. Check the jurisdiction, account, business activity and conditions before relying on a step. A branch office, unincorporated property or business elsewhere in the metro may have a different authority.

## Adding or updating a step

Keep the publishing record in `data/local-closeout.json`. Use the [Census metro estimates](https://www2.census.gov/programs-surveys/popest/datasets/2020-2025/metro/totals/cbsa-est2025-alldata.csv) for metro identifiers and [Census List 2](https://www.census.gov/geographies/reference-files/time-series/demo/metro-micro/delineation-files.html) for principal places. This release covers the 50 states and DC. It excludes micropolitan areas and territories.

Several cities can share a five-digit metro code (`cbsa`). Each location has its own seven-digit `geoid`, the two-digit state and five-digit place codes with their leading zeros. Use `censusName` when the official principal place label differs from the usual city name. A place can be absent from the short metro title. Check the local jurisdiction independently, especially for unincorporated places and cities spanning multiple counties.

The current pair of Census releases yields 717 principal places in 387 metros. Public CI checks these totals even without access to the original files. Evidence verification compares every place and metro to the two source files. When adopting a newer Census release, review any geographic changes and update the source digests, totals and affected entries together.

Give each action an issuing jurisdiction and agency, a topic, and corresponding English and Spanish eligibility and instructions. Keep official field names recognizable. Every place links back to its jurisdiction’s manual. Washington, DC links to `district-of-columbia` in both languages. Its license and tax steps remain separate from the District’s entity filings.

Use a current agency page or official form that a departing owner can use. Read the surrounding text and the actual form, including table headings, effective periods, exceptions and signature requirements. If a source describes starting service, confirm that its stop procedure covers the same kind of account. A buyer application alone cannot establish an obligation for a seller. Hold disputed amounts or instructions out of the directory until resolved.

Each citation needs an HTTPS URL, document title, retrieval time with time zone, SHA-256 of the original response body and a short supporting excerpt. Use `support` alongside `source` when another document establishes the jurisdiction, business coverage or implementation. Keep numbers and contacts grounded in the primary source. Use the oldest applicable retrieval date when scheduling review. Recheck any changed rules promptly and refresh citations within 120 days.

## Verification

After `npm run build`, run `python3 scripts/validate-local-closeout.py`. This checks the published records, dates, paired translations, rendered text, official links and both directions of the city and state links. CI uses this mode without credentials or unpublished captures.

For evidence verification add `--evidence <private-directory>`. Keep the unmodified Census files as `census.csv` and `principal.xlsx`. In the private `snapshots/` directory use the first 20 hexadecimal characters of the SHA-256 of the URL without its fragment as the file stem. Save the original response as `.bin`, extracted text as `.txt` and metadata as `.json` with `url`, `status`, `checked` and `sha256`. The check rehashes the downloads, matches place codes with Census records and matches excerpts against saved text. Inspect scans and any ambiguous text against the original page. Keep captures, OCR and research notes outside Git.

Run `node tests/local-closeout.mjs` against a local Pages preview on port 4198 with the same Playwright setup as `tests/viewport.mjs`. It covers both languages, keyboard operation, city links, same-name locations, accents, state filters, empty results and the JavaScript-disabled fallback. The directory uses the existing shared sitemap and analytics route list.
