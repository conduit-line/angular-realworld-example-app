# Plan: configurable API URL (web app side of issue #1, second run)

Source: `research.md` in this folder. Scope: the web app reads its API base URL from config, with the demo
API as default; README says how to run it with the Go API; unit tests prove it. CORS is the API's change
(done, PR conduit-line/golang-gin-realworld-example-app#3). Nothing under `.github/workflows/` changes.

## Changes, file by file

- `src/config.js` (new): `window.__CONDUIT_CONFIG__ = { apiUrl: null };` with a one-line comment; `null`
  means the default. One build (the `deploy.yml` zip) can point at any API by editing this file next to
  `index.html`.
- `src/index.html`: `<script src="config.js"></script>` in `<head>`, so it runs before the app bundle.
- `angular.json`: add `{ "glob": "config.js", "input": "src", "output": "/" }` to the build assets.
- `src/app/core/config/api-url.ts` (new):
  - `DEFAULT_API_URL = 'https://api.realworld.show/api'`;
  - `resolveApiUrl(config)`: `config` or `apiUrl` missing, `null`, or blank → default; a string → trimmed,
    trailing `/` removed; any other type → throws an `Error` naming `__CONDUIT_CONFIG__.apiUrl`;
  - `API_URL` `InjectionToken<string>`, `providedIn: 'root'`, factory `resolveApiUrl(window.__CONDUIT_CONFIG__)`;
  - global `Window` declaration for `__CONDUIT_CONFIG__?: { apiUrl?: unknown }`.
- `src/app/core/interceptors/api.interceptor.ts`: `${inject(API_URL)}${req.url}` instead of the literal.
- `README.md`: a "Using your own API" section: edit `src/config.js` (or `config.js` next to `index.html` after
  a build); the value includes `/api`, for example `http://localhost:8080/api`; unset means the demo API; how
  to run the Go API next to it (port 8080, its default `CORS_ALLOWED_ORIGINS` already allows
  `http://localhost:4200`), with a link to the API README's "Run with the web app" section.
- Unit-test setup (needed before any test can run):
  - `src/test-setup.ts`: remove the two `zone.js` imports (the app is zoneless, `app.config.ts:71`).
  - The 6 existing specs: remove their `zone.js` imports, their own `beforeAll(initTestEnvironment)` and the
    imports that leave unused. Test bodies stay as they are.
  - No new dependency; `package.json` and `bun.lock` stay as they are.

## Tests and commands

- `src/app/core/config/api-url.spec.ts` (new): default when the config is missing, `apiUrl` is missing,
  `null`, `''` or blank; a custom value is used; trailing `/` (one or more) removed; whitespace trimmed;
  relative `/api` kept; a number or object throws.
- `src/app/core/interceptors/api.interceptor.spec.ts` (new), with `provideHttpClientTesting` and
  `HttpTestingController`:
  - no config → `GET /tags` goes to `https://api.realworld.show/api/tags`;
  - `API_URL` = `http://localhost:8080/api` → `http://localhost:8080/api/tags`;
  - real interceptor chain (`api`, `token`, `error`) with a stored token: the request to the custom URL has
    `Authorization: Token <jwt>` and `withCredentials` false;
  - real chain, custom URL: a 401 on `/user` does not call `purgeAuth`; a 401 on `/articles` does.
- Commands (Node 22; bun and Node 20 are not in the image), from the repo folder:
  - `fnm exec --using 22 npx vitest run`: every suite passes, the 6 existing ones included (checked on a
    scratch copy in this phase: with the setup fix alone, 6 files, 180 tests pass);
  - `fnm exec --using 22 npx prettier --check "**/*.{ts,html,css,json,md}" "!realworld/**"`;
  - build: `git submodule update --init realworld` (reachable), `fnm exec --using 22 npx ng build`, then
    check that `dist/angular-conduit/browser/config.js` exists and `index.html` loads it before `main`.
  - delete any `package-lock.json` npm creates.
- Manual check if time allows: `ng serve`, open the app with `apiUrl` set to an unreachable URL and see the
  requests go there (network tab / Playwright request log). Not required.

## Must hold

| Property                          | Condition                                      | Check                                                |
| --------------------------------- | ---------------------------------------------- | ---------------------------------------------------- |
| Nothing changes when unset        | `config.js` missing (404), or `apiUrl` null/'' | api-url spec + interceptor spec: demo URL used       |
| Custom URL used for every request | `apiUrl` = `http://localhost:8080/api`         | interceptor spec: request URL prefix                 |
| No `//` in request paths          | value ends in `/`                              | api-url spec: `.../api/` → `.../api`                 |
| Token still sent, no cookies      | logged-in user, custom URL                     | chain spec: `Authorization: Token <jwt>`, no creds   |
| 401 handling unchanged            | custom URL, 401 on `/user` vs other endpoints  | chain spec: `purgeAuth` only for non-`/user`         |
| A bad value never falls back      | `apiUrl` is a number or object                 | api-url spec: throws, so no silent demo-API traffic  |
| One build, many environments      | built app, edit `config.js` only               | build output has `config.js`, loaded in `index.html` |
| Existing tests run again          | `vitest run` on a fresh install                | 6 existing suites pass with the new ones             |

## Decided here (no reasonable alternative to ask about)

- Name `apiUrl`, value includes `/api`, no trailing `/`, default the demo API: fixed by the contract.
- A bad type throws instead of using the default: falling back would send users' logins to the public demo
  API without anyone noticing. Blank counts as unset, matching the contract's "unset → default".
- Test setup fixed by removing `zone.js`, not adding it: the app is zoneless and no spec needs zone helpers;
  adding a dependency would need `bun.lock` regenerated, and bun is not in the image.
- Unit tests in CI: no workflow change (run goal). The PR text asks the team to add a job running
  `bun run test -- --run` (or `bunx vitest run`).
- The contract is not copied here: CI's Prettier check covers every `.md`, and reformatting a copy would change
  its hash. It is referenced below by branch, path and hash.
- Not doing: dev-server proxy, changing the e2e target, other refactors.

## Contract

No new round: the API side is finished and is not in this run. Build against the agreed contract on the API
repo, branch `ps/run-2612080504-4e1fe430e607`, `docs/work/work-2612080504-bellows-4e1fe430/contract.md`,
round 3, sha256 `267c9b3720b41c3bacfdaa0af01ffafd3a80e9edd869d3dc24ac03b06d99db1d` (checked with `sha256sum`
on a clone of commit `14eb2ed`). The web app last agreed round 2 (`e3137bec…`, first run); round 3 changes only
the §4b 401 example body to `{"errors":{"token":["is missing"]}}`, which the web app does not read beyond
`errors`. The run goal says to build against this contract, so no reply is owed.

## Open decisions

No open decisions.

- Config mechanism: runtime `config.js` setting `window.__CONDUIT_CONFIG__.apiUrl`. Decided in the first run
  of this issue (person's answer, accepted the recommendation, 2026-12-08T05:51:38Z; web app branch
  `ps/run-2612080504-4e1fe430e607`, its `plan.md`). The contract §2 names it as this side's recommendation.
- Unit tests in CI: the first run's answer (add a workflow, same time) is overridden by this run's goal (no
  `.github/workflows/` changes; say it in the PR). Recorded, not asked again.
- Allowed origins: the API's decision, settled there (person's answer, 2026-12-08T05:51:25Z).
