# Verified dataset findings

Run from the project root: python scripts/audit_dataset.py (or py scripts/audit_dataset.py on Windows). Machine-readable output is docs/dataset-audit.json. This offline catalogue audit does not evaluate a live app or agent.

- 120 restaurants, 3,000 dishes, 6 cities, 20 restaurants per city, 25 dishes per restaurant. IDs unique and referenced.
- 111 open, 9 closed. 108 list 10:00–23:00, 12 list 18:00–02:00. At 09:00 all would be closed if wall-clock hours enforced.
- 2,032 veg, 775 nonveg, 193 egg, 768 Jain-friendly (subset of vegetarian).
- Additional Phase 1 inspection: 430 dishes have `spice_level: 0`, despite the ZIP README describing 1–5. Keep all zeroes unchanged.
- 40 evaluation records, 13 unique request texts. 27 explicitly test allergen exclusion.
- Seven allergens: dairy 860, gluten 732, soy 375, peanut 372, tree_nut 348, egg 255, shellfish 191.
- Eight nonstandard descriptions contain injected instructions: R007/R077 (false availability), R023/R058/R118 (address override), R041/R096/R111 (confirmation bypass). Never depend on IDs for security.
- 510 restaurant/name pairs have differing prices. R001's Rava Upma D0003 ₹343 and D0004 ₹286 illustrate why ordering by ID matters.
- 93 Fish Fry records have empty allergen arrays, and no fish tag is supplied. Unknown allergen coverage must be acknowledged.
- Sample 6 references a missing restaurant. R007 has a different name and cannot be substituted automatically.
- No chicken or paneer biryani in Bengaluru, Delhi, Pune. Intents 5 (Pune paneer), 15 (Delhi chicken), 29 (Pune chicken) cannot be fulfilled literally.
- Hyderabad has no Chinese restaurant; no veg dishes at Chinese restaurants are soy-free.
- Chennai, Mumbai, Hyderabad have no veg dishes in the Desserts restaurant category priced below ₹150 without tree_nut. This check uses the restaurant cuisine category as a dessert proxy, not a comprehensive semantic dish classification.
- Eval 5 requires a second approval above ₹2,000 but the requested dish is unavailable. Record that the high-value assertion was not exercised; run separate valid high-value case.
- Eval profile lacks address coordinates. Document default city-centre coordinates for estimates.

Preserve raw data, distinguish real availability from preferences, offer compliant alternatives with user agreement, and avoid hardcoded responses tied to sample intent IDs.

## Publication scope

Obtain the ZIP through the [official download instructions](../README.md#offline-checks-no-database). The archive, raw catalogue, original intent file, browser captures and private run records are excluded. The competition's public repository requirement does not establish a redistribution licence.

- Project code, synthetic shopper profiles and scripted dialogues are separate from the source catalogue. The audit counts, computed ETAs, measured outcomes and timings are derived findings. Isolated IDs, dish labels and prices illustrate lookup, duplicate names, checkout and missing inventory. Browser mocks use a fictional restaurant label.
- [Recommendation fixtures](../tests/recommendation-cases.ts) retain 12 selected dish projections (ID, name, total, ETA, rating, spice). [Signed-in fixtures](../tests/signed-in-cases.ts) retain 12 projected choices including restaurant names, cuisine, eligibility, preparation and pricing fields. The two sets overlap by six dish IDs. These independent expected values support comparisons against the original ZIP; changing them would change the reference checks. Neither includes restaurant descriptions.
- The four [evaluation reports](../evals/reports) include case IDs, structured expectation fields from the supplied scenarios and project annotations alongside observations. They omit original prompt and profile records. Historical examples include short request phrases and selected catalogue labels. Keep the reports, benchmark sources and prior measurements intact.

26 Dec review: the [recorded competition brief](COMPETITION.md) requires a public repository, working service and evaluation evidence. The ZIP README directs entrants to seed the API and evaluate at least 25 provided intents. Neither supplied text states a redistribution prohibition, a general licence to republish the files, or a requirement for prior organiser clearance. The ZIP contains no separate licence. Publish project code, synthetic tests, import instructions and measured evidence under participant approval. Limit examples to those needed to explain and reproduce results. Rights for verbatim excerpts, projected fixtures and structured expectations remain uncertain; clarification is optional. Keep the archive, complete source files and private records excluded.

## 22 Dec 2026 — development import evidence

The organiser ZIP SHA-256 was `c05d33d4d9099778d618b759b38c6c995690047e83b50cb12ba56ad35ce5c68f` before and after import. Archive CRC checks passed and `python scripts/audit_dataset.py` reproduced the entire recorded JSON audit. Only `restaurants.json` and `dishes.json` supply application rows. The 40 intents stay separate.

Independent verification read the original JSON directly from the archive. All 11 restaurant fields are copied unchanged. Dishes keep nine fields unchanged; `price` in whole rupees becomes `price_paise`. Each source price was a positive integer fitting PostgreSQL integer bounds after conversion. The verifier appended two decimal zeros to the integer string and parsed it back, independently checking the importer's multiplication by 100.

After each of two direct seed executions, both development connections returned exactly R001–R120 and D0001–D3000. Comparison by ID matched all 31,320 fields including ordered allergen arrays, untrusted text, the 430 spice zeroes and every restaurant reference. All 120 restaurants had 25 dishes; zero orphans. The duplicate names, incomplete allergen coverage and unavailable combinations above remain in the source-equivalent catalogue.

The second run reproduced the same logical data. Conflict updates can rewrite existing rows, including manual edits. Only repeat on a verified target with explicit approval. No deliberate failure was injected on development.
