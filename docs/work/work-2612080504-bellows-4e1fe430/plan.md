# Plan: configurable API URL (web app side of issue #1)

Source: `research.md` in this folder. Scope: the web app reads its API base URL from config, with the demo API
as default; README says how to run against the Go API; tests prove it. CORS itself is the API's change.

## Changes, file by file

Config mechanism (decision 1, decided): runtime `config.js` read before the app boots.

- `src/config.js` (new): `window.__CONDUIT_CONFIG__ = { apiUrl: null };` — `null` means the default. Copied
  to the build root via `angular.json` assets, so one build zip (see `deploy.yml`) can be pointed at any API by
  editing one file next to `index.html`.
- `src/index.html`: `<script src="config.js"></script>` in `<head>`, before the app bundle.
- `angular.json`: add `{ "glob": "config.js", "input": "src", "output": "/" }` to build assets.
- `src/app/core/config/api-url.ts` (new): `DEFAULT_API_URL = 'https://api.realworld.show/api'`;
  `normalizeApiUrl(value)` (trim, strip trailing `/`, fall back to default on empty/non-string);
  `API_URL` InjectionToken, `providedIn: 'root'`, factory reads `window.__CONDUIT_CONFIG__?.apiUrl`.
  Global `Window` type for `__CONDUIT_CONFIG__` declared here.
- `src/app/core/interceptors/api.interceptor.ts`: use `inject(API_URL)` instead of the literal.
- `README.md`: "Using your own API" section — edit `config.js` (or `dist/.../config.js` after build), value
  includes `/api`, e.g. `http://localhost:8080/api`; how to run the Go API alongside (port and CORS env var
  as agreed in `contract.md`); default stays the demo API.
- Unit-test harness (required to add any test; decided here, see below):
  - `src/test-setup.ts`: drop `zone.js` imports (app is zoneless, `app.config.ts:139`; no spec uses
    `fakeAsync`/`waitForAsync`). Keep the single `initTestEnvironment`.
  - The 6 existing specs: remove their own `zone.js` imports and `beforeAll(initTestEnvironment)`.
  - No new dependency, so `bun.lock` stays untouched (bun is not available here to regenerate it).

- `.github/workflows/unit-tests.yml` (new, decision 2): on push/PR to main/master, like `lint.yml`:
  checkout, `oven-sh/setup-bun@v2`, `bun install`, `bunx vitest run`. Can't be run here (no bun); review
  checks it by reading and by running the same `vitest run` with Node 22.

## Tests and commands

- `src/app/core/config/api-url.spec.ts` (new): default when config missing / `apiUrl` null / empty string /
  non-string; custom value used; trailing slash(es) stripped; whitespace trimmed.
- `src/app/core/interceptors/api.interceptor.spec.ts` (new), with `HttpTestingController`:
  - no config → `GET /tags` goes to `https://api.realworld.show/api/tags`;
  - `API_URL` = `http://localhost:8080/api` → `http://localhost:8080/api/tags`;
  - with the full interceptor chain and a token: `Authorization: Token <jwt>` reaches the custom URL;
  - 401 from custom-URL `/user` does not call `purgeAuth` (error interceptor's `endsWith('/user')` still works).
- Commands (Node 22 via fnm; no bun here): `fnm exec --using 22 npx vitest run` — all suites pass, including
  the 6 existing ones; `fnm exec --using 22 npx prettier --check "**/*.{ts,html,css,json,md}" "!realworld/**"`.
- Build check if the `realworld` submodule can be fetched: `npx ng build`, then confirm
  `dist/angular-conduit/browser/config.js` exists. If not fetchable, say so in review.

## Must hold

| Property                          | Condition                                   | Check                                                  |
| --------------------------------- | ------------------------------------------- | ------------------------------------------------------ |
| Nothing changes when unset        | `config.js` missing, or `apiUrl` null/empty | spec: default URL used for every request               |
| Custom URL used for every request | `apiUrl` = `http://localhost:8080/api`      | interceptor spec: request URL prefix                   |
| No `//` in paths                  | value has trailing `/`                      | api-url spec: `.../api/` → `.../api`                   |
| Token still sent to our API       | logged-in user, custom URL                  | chain spec: `Authorization: Token <jwt>`               |
| 401 on `/user` handled as before  | custom URL                                  | chain spec: `purgeAuth` not called for `/user`         |
| One build, many environments      | built app, edit `config.js` only            | build output contains `config.js`; README step         |
| App boots if `config.js` 404s     | file removed from deploy                    | `window.__CONDUIT_CONFIG__` undefined → default (spec) |
| Unit tests run on every PR        | push/PR to main                             | `unit-tests.yml` present; same `vitest run` green here |

## Decided here (no reasonable alternative to ask about)

- Setting name `apiUrl`, value includes `/api` (matches today's constant and the spec's `/api` prefix).
- Token header stays `Authorization: Token <jwt>` (RealWorld spec, `token.interceptor.ts:10`).
- Fix the test harness without a new dependency (above): needed for the issue's "tests on both sides".
- Not doing: dev-server proxy, changing e2e target, other refactors.

## Contract

Provider: the Go API repo (26da56a2-…) writes `contract.md`. This repo is the consumer: pull the offer,
check its sha256, reply AGREED/REJECT/OPTION. What this side needs from it: allowed headers `Authorization`,
`Content-Type`; methods GET/POST/PUT/DELETE/OPTIONS; no credentials; the allowed-origins env var name and
default (must include `http://localhost:4200`); the API's local port/base path.

Rounds (contract pulled to `docs/kb/peers/golang-gin-realworld-example-app/…/contract.md`; transfer
dest must be under `docs/kb/peers/`, so it can't land in the run folder):

- Round 1: offer `1f40f1af-…`, sha256 `e3d62a3e…8167e` (checked). Names: `CORS_ALLOWED_ORIGINS` (default
  `http://localhost:4200`), `PORT` 8080, `apiUrl` with `/api`, `Authorization: Token`, no credentials.
  Reply OPTION (msg `3fde92f0-…`): make the `apiUrl` mechanism in §2 neutral, since it's pending decision 1.
- Round 2: offer `155c07c6-…`, sha256 `e3137bec02f97675a2f2bbc3328eac53959dfe6308b24f283c08356a608556cd`
  (checked; diff vs round 1 is only §2, now mechanism-neutral). Reply AGREED (msg `f9c84e3e-…`).
  Agreed copy, byte-identical (same sha256): `contract.md` in this run folder.

## Open decisions (asked in one flare)

1. Config mechanism: runtime `config.js` (recommended) vs build-time `environment.ts` + `fileReplacements`
   vs runtime `config.json` fetched at startup. — Decided: runtime `config.js` (person's answer, accepted
   the recommendation, 2026-12-08T05:51:38Z).
2. Add `vitest` to CI in this change. — Decided: add it, as a new `unit-tests.yml` workflow (person's
   answer, accepted the recommendation, 2026-12-08T05:51:38Z).
3. Allowed origins: the API's question; owned by the provider's plan and contract.
