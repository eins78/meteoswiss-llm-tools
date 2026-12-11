# meteoswiss-mcp

## 4.3.1

Released 2026-12-11

### Patch Changes

- ff8cc5a: A forecast or measurement cell that is not plain decimal text (for example `0x10`, `0b11`, `0o7`, or blank) is now treated as missing instead of being read as 16, 3, 7 or 0.

## 4.3.0

Released 2026-11-17

### Minor Changes

- 8a092cf: `meteoswissWeatherSituation`: with `map: "grid"` the grid now states its size in `grid.cols` (characters per row) and `grid.row_count` (number of rows), so a model no longer has to count. The description explains `missing` (point-hours without a weather symbol), says to use `meteoswissWeatherMapExperimental` when it is listed and the user wants to see a map, and the `source` text now carries the MeteoSwiss links.
- 0aeb5ab: The server now sends short recipes in its `instructions` (the `initialize` result), so an agent knows which tools to call, in which order, for questions that need more than one call: where to catch the sun or get above the fog, where it is sunny or wet across Switzerland, how high the fog reaches, and one place now or later. A new `sunFinder` prompt takes a day, a start place and a travel radius in km and follows the first recipe; clients that list prompts show it (in Claude Code as `/mcp__meteoswiss-mcp__sunFinder`). The server's home page JSON now lists `meteoswissWeatherSituation` and the new prompt.
- 2296730: New, experimental and off by default: a weather map as an MCP App. With `METEOSWISS_MAP_APP=true` the server offers `meteoswissWeatherMapExperimental` (title "Weather map (experimental)"; it may change or go away) to clients that render MCP Apps (Claude, ChatGPT, VS Code, Cursor and others). It takes the inputs of `meteoswissWeatherSituation` and returns the same answer with the 5 km grid; the client shows a map of Switzerland with the weather per cell, the regions and a legend. Clients that do not render MCP Apps see no change, and neither do the answers of the existing tools.

### Patch Changes

- bfb76b5: All 8 tools now declare that they only read (`readOnlyHint: true`, `destructiveHint: false`, `openWorldHint: true`) and carry a human `title`. Clients that ask before every tool without a read-only hint, such as ChatGPT developer mode, no longer treat weather calls as write actions.

## 4.2.1

Released 2026-11-15

### Patch Changes

- 2c35f47: Fixes found by a QA pass over `meteoswissWeatherSituation`:
  
  - The tool now rejects a parameter it does not know (for example `min_altitude` for `min_altitude_m`) with an error that names it, instead of silently returning an unfiltered count.
  - A window that begins before the run's first hour or ends after its last hour now says so in its warning ("2 before the run's first hour"), instead of blaming sparse steps.
  - The legend lists only categories the answer shows, so it no longer names one whose share rounded to 0 %.
  - The description now says that a few places have two points, that one clear sky can show as `sunny` and `clear_night` around sunrise and sunset, and that `fog_or_stratus` at high altitude usually means a summit in cloud.
  - The text copy of the answer is compact JSON (about half the size); `structuredContent` is unchanged.
  - `meteoswissLocalForecast`: `generated` is now the forecast run (for example `2026-11-15T11:00:00Z`) instead of the day's first upload (about 04:00 UTC).
  - A postal code shared by several points (6900: Lugano, Massagno, Paradiso) now resolves to its own place, Lugano, instead of the last one listed.

## 4.2.0

Released 2026-11-14

### Minor Changes

- de00071: A forecast weather-situation overview for all of Switzerland, so an assistant can answer "where will it be sunny, foggy or wet tomorrow at 10:00, and where do I get out of the fog?" Until now the tools gave one place per call and one symbol per day. New tool `meteoswissWeatherSituation`: the weather over Switzerland at one hour. It counts MeteoSwiss's hourly weather symbol at all ~5800 forecast points in ten categories (sunny, clear night, partly sunny, cloudy, high cloud, fog or stratus, rain, sleet, snow, thunder) per MeteoSwiss forecast region and altitude band, for area questions such as "where is it sunny?" or "how high does the fog reach?". It counts one hour or a window of up to 12 hours (`until`), and can be narrowed to one region, a box (`bbox`), an air distance around a place (`near`, up to 150 km) and an altitude range. For Jura, Mittelland and Alpennordhang it also estimates the top of a fog sea (`fog_top_m`, experimental) and the share of sun above it. With `map: "grid"` it adds a coarse map: the most frequent category in each 5 km cell, as text rows. An overcast or partly sunny hour under a low cloud deck counts as fog or stratus, because the symbol alone often misses it. The tool reads the same files as `meteoswissLocalForecast` with `detail: "sky"`, so it adds no forecast download. The descriptions of `meteoswissLocalForecast` and `search` now point to it for area questions.
  
  The seven forecast regions are not Open Data: the server downloads them from the MeteoSwiss website on first use and keeps them for 30 days in a part of the disk cache that the size limit never evicts (Source: MeteoSwiss). Two new optional settings: `FORECAST_REGIONS_BASE_URL` (where the files come from) and `FORECAST_REGIONS_CACHE_TTL` (how long they are kept). Points outside the seven regions are counted in the nearest one.

## 4.1.0

Released 2026-11-13

### Minor Changes

- f3aac54: `meteoswissLocalForecast` has a new input `detail`. With `detail: "sky"`, each `hourly[]` entry also has `weather_code` and `weather` (for example "fog" or "stratus") and `cloud_low_pct`, `cloud_mid_pct`, `cloud_high_pct` in percent. Before, the symbol came once per day, so a foggy morning read as "very cloudy". Weather stations get the hourly symbol too. The default (`"basic"`) answer is the same as before: a forecast eval showed that the larger answer costs small models about 12 points on 5-day questions. A `"sky"` call reads three more files, so the default `OGD_PARSE_CACHE_MAX_BYTES` is now 256 MiB (was 128 MiB) and the default `OGD_CACHE_MAX_BYTES` is now 512 MiB (was 256 MiB). If you set them yourself, make sure they hold one forecast run: about 140 MB parsed and 290 MB on disk.

### Patch Changes

- 3a77d3e: With `detail: "sky"`, a failed download of a cloud cover file (or, for a station, of the hourly weather symbol file) no longer fails the call. The fields from that file are `null`, and the answer has a `warnings` list that names the file. Answers without `"sky"` do not change.
- eb4d0fa: Update `hono` to 4.13.18 and `@hono/node-server` to 2.1.8, reached through `@modelcontextprotocol/sdk`, to fix published security advisories (GHSA-h7mg-cq63-vhpq, GHSA-46wx-v44x-9hh2, GHSA-4h7h-rv7c-7m2v and three more for `mount()`, path backslashes and WebSocket upgrades). No tool behaviour changes.

## 4.0.1

Released 2026-11-02

### Patch Changes

- d0d10b5: The landing page now links to the new documentation site, https://code.178.is/meteoswiss-llm-tools/ (user guide, running your own instance, development). No change to tools or behaviour.
- 93da8de: The container image now runs on Node.js 26 LTS (`node:26-alpine`, was `node:24-alpine`), and `@types/node` is `^26`. The supported range is unchanged: `engines.node` stays `>=22.0.0`, so installs from npm on Node 22 and 24 keep working.
- 1d004c1: Update dependencies to fix published security advisories: `zod` 4.6.7 (GHSA-mrhx-c7xc-m3w5), `body-parser` 2.4.0 (GHSA-27r3-jxmh-p828), `qs`, `undici`, `fast-uri`, `ip-address`, `hono` and `@hono/node-server`, reached through `@modelcontextprotocol/sdk` 1.32.2, `express` 5.3.0 and `express-rate-limit`. No tool behaviour changes. `tools/list` now advertises nullable fields as `"type": ["string", "null"]` instead of `anyOf`; the two forms are equivalent JSON Schema.

## 4.0.0

Released 2026-10-20

### Major Changes

- 94d21aa: **Breaking for deployments behind a reverse proxy:** `TRUST_PROXY` now defaults to `0` (was `1`). With the old default, a client that reached the server directly could send a different `X-Forwarded-For` on each request and get a fresh rate-limit bucket every time. If the server runs behind one proxy such as Caddy, set `TRUST_PROXY=1` before upgrading, or every client shares the proxy's rate-limit bucket.
  
  The server logs a warning the first time a request with `X-Forwarded-For` arrives while `TRUST_PROXY=0`.

### Minor Changes

- 6f1182b: New `MAX_SESSIONS_PER_CLIENT` setting (default `10`) limits how many sessions one client IP can hold open. Before, one client could open every one of the `MAX_SESSIONS` slots and keep them alive with pings, so all new clients got 503 for as long as it kept pinging. An initialize over the client's quota now gets 429; the client's other sessions keep working. The client IP is the one the rate limiter sees, so set `TRUST_PROXY` correctly behind a proxy.

### Patch Changes

- 1111805: A JSON-RPC batch on `POST /mcp` now counts every message it carries against the per-client rate limit. Before, the batch counted as one request, so one POST could run up to 100 tool calls. A batch that goes over the remaining quota gets 429.
- 0fdbbef: The `fetch` tool now drops the query string, fragment and userinfo from a page URL before it fetches and caches the page. Before, every `?…` or `#…` variant of one page was a new cache entry and a new upstream fetch, so the cache could be bypassed without limit.
- 4875891: The rate limiter now runs before the JSON body parser, so a client over its quota is refused before its body is read. The parser only runs on `/mcp`, and it refuses compressed request bodies (415) instead of inflating them. Malformed JSON now gets 400 with a JSON-RPC parse error, and an oversize body gets 413. Both returned 500 before.
- b853621: Tool failures are now logged as one sanitized stderr line. Before, the error object was logged as is, and resolver messages carry the raw tool argument, so a newline in an argument could start a forged log line. The full error stays available in the debug log.

## 3.1.2

Released 2026-10-11

### Patch Changes

- 3516936: Forecast requests are much faster. The cached forecast CSVs are no longer re-parsed on every request: each file is parsed once per cached version into a compact in-memory index, and concurrent requests share one download and one parse. The parse itself is also more than 25x faster (a schema-specific byte scanner that falls back to the generic parser on any unexpected input) and runs on up to two worker threads, so it no longer blocks the event loop. A cold forecast call drops from about 12 s to under 1 s, a warm one to a few milliseconds, and eight concurrent calls from about 90 s to about 1 s. Retained memory is bounded by `OGD_PARSE_CACHE_MAX_BYTES` (default 128 MiB, `0` disables retention); `OGD_PARSE_WORKERS` sets the worker count (default 2, `0` parses on the main thread).

## 3.1.1

Released 2026-10-11

### Patch Changes

- 70bf04e: Bump runtime dependencies for security advisories: `@modelcontextprotocol/sdk` ^1.32.1 (GHSA-6qxp-vccf-f47h), `js-yaml` ^5.4.3 (GHSA-r3ph-w7gj-g6xm), plus refreshed `pnpm.overrides` security pins (`shell-quote`, `fast-uri`, `undici`, `ws`, `brace-expansion`, `proxy-addr`, `ip-address`, `@typescript-eslint/utils`). Ignore unpatchable `braces` advisory GHSA-vfj7-8cjw-p6xm (no fixed release exists yet).

## 3.1.0

Released 2026-09-11

### Minor Changes

- 28a5ad8: `search` and `fetch` now cache the converted page, not just the fetched HTML. Repeat requests for the same page skip the conversion entirely, several requests for one page while it is being fetched share a single fetch, and a page that has just expired is served immediately while it refreshes in the background — so a MeteoSwiss outage degrades to slightly-stale content instead of an error. Same page, three consecutive requests: **271 / 62 / 59 ms → 232 / 0 / 0 ms**.

  When a page cannot be fetched, the 404 message now shows the full URL that was requested rather than the raw `id`, so a client that passed a bare path can see what it actually asked for.

  New optional environment variables: `CONTENT_CACHE_TTL_MS`, `CONTENT_CACHE_SWR_MS`, `CONTENT_CACHE_MAX_ENTRIES`, `CONTENT_MEMO_MAX_ENTRIES`. An empty value is treated as unset rather than as zero, so `CONTENT_CACHE_TTL_MS=` does not silently disable the cache.

### Patch Changes

- e8ee6f7: Security: the published Docker image is now built with every dependency override applied, and those overrides have been refreshed to close the advisories outstanding against the bundled dependencies.

  Dependencies only — no API, tool or behaviour change.

- 83dd2f1: Fix intermittent failures in the forecast and current-weather tools. A request could fail with `ENOENT: no such file or directory, rename …` even though the weather data had been fetched successfully — a failing _cache_ write was taking down the whole request.

  Caching is now treated as the optimisation it is: if a cache write fails the data is still returned, and the failure is logged where it can actually be seen. The conditions that produced the error in the first place are gone.

  New optional environment variable: `OGD_CACHE_DIR_REAP_MIN_AGE_MS` (default `60000`) — how long an empty cache directory must have been idle before it is reclaimed.

## 3.1.0-rc.0

Released 2026-09-11

### Minor Changes

- 28a5ad8: `search` and `fetch` now cache the converted page, not just the fetched HTML. Repeat requests for the same page skip the conversion entirely, several requests for one page while it is being fetched share a single fetch, and a page that has just expired is served immediately while it refreshes in the background — so a MeteoSwiss outage degrades to slightly-stale content instead of an error. Same page, three consecutive requests: **271 / 62 / 59 ms → 232 / 0 / 0 ms**.

  When a page cannot be fetched, the 404 message now shows the full URL that was requested rather than the raw `id`, so a client that passed a bare path can see what it actually asked for.

  New optional environment variables: `CONTENT_CACHE_TTL_MS`, `CONTENT_CACHE_SWR_MS`, `CONTENT_CACHE_MAX_ENTRIES`, `CONTENT_MEMO_MAX_ENTRIES`. An empty value is treated as unset rather than as zero, so `CONTENT_CACHE_TTL_MS=` does not silently disable the cache.

### Patch Changes

- e8ee6f7: Security: the published Docker image is now built with every dependency override applied, and those overrides have been refreshed to close the advisories outstanding against the bundled dependencies.

  Dependencies only — no API, tool or behaviour change.

- 83dd2f1: Fix intermittent failures in the forecast and current-weather tools. A request could fail with `ENOENT: no such file or directory, rename …` even though the weather data had been fetched successfully — a failing _cache_ write was taking down the whole request.

  Caching is now treated as the optimisation it is: if a cache write fails the data is still returned, and the failure is logged where it can actually be seen. The conditions that produced the error in the first place are gone.

  New optional environment variable: `OGD_CACHE_DIR_REAP_MIN_AGE_MS` (default `60000`) — how long an empty cache directory must have been idle before it is reclaimed.

## 3.0.0

Released 2026-07-18

### Major Changes

- ee27745: **Breaking:** `meteoswissLocalForecast`'s daily forecast shape has changed. The nested `temperature: { min, max, unit }` and `precipitation: { total, unit, hourly }` objects are removed, replaced by flat, unit-suffixed daily fields plus a unified hourly breakdown across all series (previously precipitation-only, and only for postal codes/mountain points):
  - `temperature.min`/`temperature.max` → `temperature_min_c`/`temperature_max_c`
  - `precipitation.total` → `precipitation_total_mm`
  - `precipitation.hourly` → merged into the new `hourly` array below (alongside temperature/sunshine/wind, not precipitation-only)
  - New: `sunshine_total_minutes`, `wind_avg_kmh`, `wind_gust_max_kmh`

  Each day now includes `hourly: Array<{ time, temperature_c, precip_mm, sunshine_minutes, wind_kmh, wind_gust_kmh }> | null` — one unified per-hour object per series (`time` is local Europe/Zurich, DST-aware; each field is independently `null` on a per-series data gap). Weather stations now receive this hourly breakdown too (previously always `null`).

  For postal codes/mountain points, every summary field is derived from the same hourly series shown alongside it. For weather stations, `temperature_min_c`/`temperature_max_c`/`precipitation_total_mm` remain MeteoSwiss's own official daily aggregates (a separately-curated product that may not exactly match summing/averaging the attached hourly series — expected, not a data error); `sunshine_total_minutes`/`wind_avg_kmh`/`wind_gust_max_kmh` have no official daily product and are always derived from the hourly series, even for stations.

  Consumers parsing the old nested `temperature`/`precipitation` objects must update to the flat field names.

- 833345e: Fix nine findings from a 3-model QA sweep of v2.3.2 (issue #110):
  - **BREAKING:** `fetch` no longer returns the duplicate `content` field (`text` is now the sole, canonical body field — halves payload size for every fetch call).
  - **BREAKING:** `search` no longer accepts a `pageSize` parameter. The upstream Solr API silently ignores `rows` and always returns 10 results per page; the parameter gave a false impression of control. Response metadata now reports the actual delivered count instead of echoing back the (unhonored) request, and pagination offsets are fixed so `page` navigation is consistent.
  - `meteoswissCurrentWeather` coordinate lookups now skip a geometrically-nearer station that lacks temperature data (e.g. Uetliberg) in favor of the nearest station that reports it (e.g. SMA/Fluntern for central Zürich).
  - `meteoswissCurrentWeather("Zurich")` now resolves to SMA (Fluntern), matching how `meteoswissClimateData` already resolves "Zurich" — previously it resolved to KLO (Kloten) due to a same-city name-scoring tie-break.
  - `meteoswissPollenData` now always reports all 7 species the OGD network measures, with an explicit `status: "no-current-data"` marker for any species absent from the latest reading (e.g. out of season) instead of silently omitting it. Ambrosia (ragweed) is documented in the tool description as a forecast-only category not present in this measurement feed.
  - `meteoswissLocalForecast` weather icon codes 36–42 (previously "unknown") are now mapped to descriptions and SVG URLs.
  - `meteoswissLocalForecast`'s tool description no longer references the invalid station abbreviation `"ZUE"` (replaced with the valid `"SMA"`).
  - `meteoswissClimateData` now includes a `note` explaining the available date range and suggesting `resolution="monthly"` when a daily query's date filter returns no data, instead of a bare empty array.
  - `fetch` markdown/text output no longer leaks decorative icon labels (e.g. "chevron-small-right") from MeteoSwiss's web components.

### Minor Changes

- 19535c2: All 7 tools now declare Zod output schemas and return MCP `structuredContent` alongside the JSON text content. Tool registrations migrated from the deprecated `server.tool()` to `registerTool()`, so `tools/list` now advertises each tool's full output shape (with per-field descriptions) in addition to its input schema, and the SDK validates every response against the declared schema at runtime. Response shapes are unchanged — the previously hand-written TypeScript response types are now derived from the schemas via `z.infer`.
- 838a31e: Round numeric measurement values in tool output by unit (e.g. temperature and wind to 1 decimal place) for cleaner, more consistent display. Coordinates, elevations, IDs, and timestamps are unaffected.

### Patch Changes

- d88c8dc: Functional correctness fixes from the 2026-07-11 review, all addressing cases where a tool returned confidently wrong or empty data instead of an error:
  - **Session-capacity rejection returns 503, and `stop()` closes the listener (FUN-13, FUN-12):** hitting `MAX_SESSIONS` now surfaces as a clean 503 checked before transport creation (it previously threw deep inside request handling and returned a generic 500 with a possible double-close); and `stop()` now actually closes the HTTP listener instead of leaking it.
  - **Root `/` endpoint and doc drift fixed (FUN-14, FUN-19):** the capability list now includes `meteoswissClimateData` (via a single shared const), the climate `network` field description matches its real values, unused `validation-errors.ts` is removed, and the STAC client fails fast in fixture mode instead of falling through to the live API.
  - **Reverse-geocode failures are no longer cached (FUN-10):** a single transient error while resolving a station's municipality was stored as a permanent `null`, suppressing that field until restart. Only resolved outcomes (a hit or a genuine no-result) are cached now; transient errors are retried on the next request.
  - **Input schemas are hardened (FUN-16, FUN-17, FUN-18, FUN-15):** free-text inputs (`query`, `location`, `station`, `search`) are capped at 200 chars and `fetch.id` at 2048; `search.page` is capped at 1000; `parseNumeric` now rejects non-finite values (`Infinity`, `1e309`); and the `station`/`coordinates` precedence ("coordinates wins") is documented on both tools that accept them.
  - **Search fixture resolver no longer masks missing fixtures (TEST-2, TEST-3):** the test-mode search resolver fell back to "read the first file in the language directory and substring-filter it," which could return unrelated results for a missing/renamed fixture. Query slugs are now diacritic-insensitive (so `météo` resolves to `meteo-results.json` by exact match) and an absent fixture returns empty (a genuine no-match) instead of arbitrary content. The multi-word search tests now assert real result content, not just array shape.
  - **The Solr search response is Zod-validated (FUN-9):** it was cast (`as SolrResponse`) with all-optional fields and `|| 0` / `|| []` fallbacks, so a valid-JSON error payload or shape change silently became "0 results". It's now validated (requiring `response.docs` to be an array) and throws on mismatch.
  - **Non-retryable 4xx responses are no longer retried (FUN-8):** 404/400 etc. were retried 3× (≈3.6 s wasted latency per missing resource); the retry loop now skips 4xx except 408/429.
  - **Station forecasts no longer drop all days when the `tre200dx` asset is missing (FUN-6):** the station day list derived solely from the `tre200dx` (daily max-temp) timestamps, so a run missing just that asset returned `forecast: []` even with all hourly data fetched. It now unions every daily-aggregate's dates with the hourly days, matching the non-station path.
  - **Climate date filters are validated as YYYY-MM-DD (FUN-5):** `start_date`/`end_date` were plain strings compared lexicographically against `YYYY-MM-DD` row dates, so `2020-1-1`, `01.01.2020`, or `2020/01/01` were accepted and silently mis-filtered (e.g. `"2020-01-15" >= "2020-1-1"` is false). Both fields now require `^\d{4}-\d{2}-\d{2}$`.
  - **Pollen tool fails loudly on a total outage (FUN-4):** when every per-station fetch failed, `meteoswissPollenData` returned `{stations: []}` as a success, which the model reported as "no pollen data available." It now throws (surfacing the underlying error) when no station yields any data.
  - **Measurement timestamps are now genuine ISO 8601 (FUN-3):** `meteoswissCurrentWeather` and `meteoswissPollenData` returned raw CSV cells (`202603281940` or `08.04.2026 14:30`) despite advertising ISO 8601, so an LLM could misparse the measurement time. Both fixed-width formats are now normalized to `YYYY-MM-DDTHH:mm:ssZ` (UTC).
  - **Forecast day filtering uses the Europe/Zurich date (FUN-2):** the "drop past days" filter compared Zurich-bucketed forecast dates against a UTC "today", so every night between local midnight and 01:00 (winter) / 02:00 (summer) it dropped a genuinely-future day and surfaced yesterday. It now computes "today" in Europe/Zurich, matching how the days are bucketed.
  - **Climate station resolution no longer accepts international city names (FUN-1):** the NBCN resolver behind `meteoswissClimateData` gained the same blocklist and geocoded-name-match guards its SMN/forecast siblings already had, so `{station: "Paris"}` now errors instead of silently returning Payerne's climate data. The shared name-match guard was de-duplicated into `name-matcher.ts` so it can't drift between the three resolvers again.

- fc3750a: Security hardening from the 2026-07-11 security review, focused on the unauthenticated DoS chain and defense-in-depth:
  - **Rate limiting now works behind the proxy (SEC-2):** set Express `trust proxy` (configurable via `TRUST_PROXY`, default 1 hop) so `req.ip` reflects the real client via `X-Forwarded-For` instead of collapsing every client into a single shared rate-limit bucket. A fixed hop count is used (not `trust proxy: true`) so clients cannot spoof their IP.
  - **The `fetch` tool no longer blocks the event loop unboundedly (SEC-1):** removed the dead `Promise.race` "10 s timeout" (which never interrupted the synchronous JSDOM parse), added a hard 5 MB pre-parse size cap, and parse the HTML once (the text format previously instantiated a second JSDOM).
  - **Outbound response bodies are now bounded in bytes and time (SEC-3):** both the HTML and CSV fetch paths stream into a capped buffer (configurable via `MAX_RESPONSE_BYTES`, default 50 MiB) and reject oversized bodies up front via `Content-Length`; the content-fetch path also regained its 30 s default timeout (previously it silently passed no timeout, leaving requests unbounded in time).
  - **The `fetch` allowlist is now re-checked on redirects and pins scheme/port (SEC-4, SEC-8):** the content path follows redirects manually and re-runs the domain allowlist on every `Location` hop (an upstream open redirect can no longer escape it), and requires `https:` on the default port. Adds direct unit coverage of the allowlist rejection path, which fixture-mode integration tests never exercised (TEST-1).
  - **CORS no longer allows credentials (SEC-7):** set `credentials: false` so the server never combines a reflected `Origin` with `Access-Control-Allow-Credentials` — harmless today (no auth/cookies) but a latent credential-theft footgun the day one is added.
  - **User input is sanitized in log lines (SEC-10):** free-text parameters are truncated and JSON-escaped before interpolation into stderr logs, so a newline in the input can no longer forge additional log lines.
  - **The in-memory HTTP and geocode caches are now LRU-bounded (SEC-6):** both gained an entry cap with least-recently-used eviction (`HTTP_CACHE_MAX_ENTRIES` default 1000, `GEOCODE_CACHE_MAX_ENTRIES` default 2000), so distinct URLs / query strings can no longer grow them without bound.
  - **The disk CSV cache is now bounded and traversal-safe (SEC-5):** cache keys are resolved and asserted to stay under the cache directory (a future user-derived key can no longer traverse out), orphaned `.tmp` files are swept, and the cache is pruned LRU-by-mtime once it exceeds a total-bytes ceiling (`OGD_CACHE_MAX_BYTES`, default 256 MiB).

- 41330a2: Document the `meteoswissClimateData` tool on the service homepage, correct the station count in tool descriptions and docs (~300 measurement stations: ~160 full weather + ~140 precipitation-only), and link the new skill-vs-MCP case study from the homepage.

## 2.3.2

Released 2026-04-20

### Patch Changes

- 7eb1e59: Restore ChatGPT Deep Research / Connectors compatibility for the `fetch` tool. The v2.3.1 release renamed the `fetch` argument from `id` to `url`, which broke the canonical contract that ChatGPT (and the OpenAI Responses API Deep Research models) expects. This release renames it back to `id`, adds the canonical `text` and top-level `url` fields to the `fetch` response, keeps `content` as a back-compat alias of `text`, and adds an integration test suite + tool-manifest snapshot to prevent the regression from recurring. See `docs/plans/2026-04-19-chatgpt-fetch-compat.md` for the full investigation and references.

## 2.3.1

Released 2026-04-18

### Patch Changes

- fa7ab7b: Expose `meteoswiss_mcp_build_info{version, node_version}` Prometheus gauge for version observability. Enables the Grafana dashboard to show the deployed version of each environment (TEST and PROD) at a glance without querying MCP endpoints.

## 2.3.0

Released 2026-04-18

### Minor Changes

- 615eb7a: Add Tier 1 OGD features: SMN-precip stations, climate data tool, visual observations.
  - **SMN-precip**: Merge ~248 precipitation-only stations into meteoswissCurrentWeather (per-station CSV fallback)
  - **meteoswissClimateData**: New tool for NBCN homogeneous climate series (29 climate + 46 precip stations, daily/monthly/yearly)
  - **Visual observations**: Enrich currentWeather with cloud cover, fog, rain, snowfall, hail, snow coverage for 8 OBS stations
  - **CSV parser**: Replace custom parser with csv-parse/sync library

### Patch Changes

- de9c937: Fix location resolver robustness across all MCP tools. Non-Swiss inputs, invalid station codes, and gibberish now return helpful errors instead of silently resolving to wrong Swiss locations.
  - **International city blocklist**: Reject well-known non-Swiss city names (Paris, London, Tokyo, etc.) before geocoding, preventing false-positive Swiss station matches (e.g. Paris → Payerne)
  - **Post-geocoding name guard**: Reject gibberish inputs (NOTASTATION, ABCDE) that the swisstopo API resolves to unrelated Swiss coordinates
  - **Non-Swiss error messages**: Return descriptive errors with examples and a pointer to `meteoswissStations` for invalid inputs, matching the `meteoswissPollenData` reference pattern
  - **Postal-code prefix fallback**: Round-number parent postal codes (1200 → Geneva, 3000 → Bern) now resolve correctly
  - **Geocoder origin restriction**: swisstopo queries restricted to `zipcode`, `gg25`, `district`, `kantone` origins to prevent non-Swiss city names from matching Swiss street labels
  - **Scored name matching**: Prevents "Bern" from resolving to Bernina; Swiss bounding box and distance threshold reject out-of-country inputs
  - **OBS visual observations**: Boolean fields (`has_rain`, `has_snowfall`, etc.) always return `true`/`false` instead of being stripped when MeteoSwiss reports "-" (not observed)
  - **`fetch` tool**: Revert unintentional breaking parameter rename — `id` reverted to `url`

## 2.2.1

Released 2026-04-03

### Patch Changes

- 32373ae: Fix fetch tool returning empty content bodies, pollen data empty results, and forecast stale-day entries.
  - **fetch:** Extract content from MeteoSwiss web component attributes (`<mch-text html="...">`) that JSDOM cannot render via shadow DOM
  - **fetch:** Clarify that `id` parameter must be a full URL from search results
  - **pollen:** Update data URL from `_d_now.csv` to `_d_recent.csv` after MeteoSwiss OGD rename
  - **forecast:** Filter out past dates before slicing to requested days count
  - **search:** Document upstream pagination overlap and date-asc sort behavior

## 2.2.0

Released 2026-04-03

### Minor Changes

- ff0cf3b: Add opt-in Prometheus metrics via `prom-client` (#58). Set `METRICS_ENABLED=true` to expose a standard `/metrics` endpoint; when unset or `false` (default), `/metrics` returns 404 and all recording functions are no-ops.
  - **Metrics exposed**: `mcp_tool_calls_total{tool_name}` (counter), `mcp_tool_call_duration_seconds{tool_name}` (latency histogram), `mcp_active_sessions` (gauge), `mcp_requests_total{method}` (HTTP request counter), and `nodejs_*` runtime metrics (memory, GC, event loop)
  - **Privacy**: No user data is collected — only tool names, HTTP methods, and session counts

## 2.1.0

Released 2026-03-29

### Minor Changes

- 0ba372a: Add weather icon SVG URLs to forecast responses. Each daily forecast now includes a `weather_icon_url` field linking to the official MeteoSwiss SVG pictogram. The skill documentation is updated with the URL pattern.

## 2.0.2

Released 2026-03-29

### Patch Changes

- a976037: Add MCP Registry metadata (`mcpName` + `server.json`) and register with the official MCP Registry.

## 2.0.1

Released 2026-03-29

### Patch Changes

- 63f6f7f: Add an automated GitHub Actions release pipeline (#50). Publishes to npm via Trusted Publishers (OIDC, no tokens) and builds multi-platform Docker images (amd64 + arm64) to GHCR. Also fixes the published npm package size (65 kB, previously 81 MB) and adapts the Docker build and release workflow to the monorepo layout.

## 2.0.0

Released 2026-03-29

### Major Changes

- d6b1c62: Complete rewrite on MeteoSwiss Open Government Data (OGD) — the same data powering the MeteoSwiss app and website (#43).
  - **Monorepo restructure** under `meteoswiss-llm-tools`, ready for future packages
  - **New tools**: `meteoswissLocalForecast` (multi-day forecasts for ~6000 Swiss locations by postal code, station, or place name), `meteoswissCurrentWeather` (real-time measurements from ~160 automatic weather stations), `meteoswissStations` (station discovery and search), `meteoswissPollenData` (pollen data from ~15 monitoring stations), plus `search` and `fetch` for MeteoSwiss website content
  - **Removed** the region-based `meteoswissWeatherReport` tool
  - **Transport**: Migrate from SSE to MCP Streamable HTTP (SDK 1.28+)
  - **Dependencies**: Upgrade to Zod 4

## 1.0.0

Released 2025-06-09

### Major Changes

- 74b8c37: First stable release — MCP server for MeteoSwiss weather data.
  - **`meteoswissWeatherReport`** tool: weather reports for Swiss regions (north / south / west)
  - Multi-language support (DE, EN, FR, IT)
  - HTTP/SSE transport with `mcp-remote` integration
  - Docker support and a homepage with installation instructions
