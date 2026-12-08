# Build log: configurable API URL (web app side of issue #1)

## Files changed

- `src/config.js` (new): `window.__CONDUIT_CONFIG__ = { apiUrl: null }` with a two-line comment.
- `src/index.html`: `<script src="config.js"></script>` in `<head>`.
- `angular.json`: `config.js` added to the build assets (copied as-is to the output root).
- `src/app/core/config/api-url.ts` (new): `ConduitConfig`, `Window.__CONDUIT_CONFIG__` type,
  `DEFAULT_API_URL`, `resolveApiUrl()`, `API_URL` injection token (root, reads `window.__CONDUIT_CONFIG__`).
- `src/app/core/interceptors/api.interceptor.ts`: prefixes requests with `inject(API_URL)`.
- `README.md`: "Using your own API" section (under Getting started), links the API README "Run with the web app".
- Test setup: `src/test-setup.ts` and the 6 existing specs no longer import `zone.js`; the specs no longer call
  `initTestEnvironment` themselves (plus the imports that became unused). Test bodies unchanged.
- Not changed: `.github/workflows/`, `package.json`, `bun.lock`.

## Tests added

- `src/app/core/config/api-url.spec.ts` (14 tests): default value; default for missing config / missing,
  `null`, empty, blank `apiUrl`; custom URL; trailing `/` and `//` removed; trimmed; relative `/api` kept;
  number and object throw; `API_URL` default when `config.js` did not load; `API_URL` reads the window config.
- `src/app/core/interceptors/api.interceptor.spec.ts` (6 tests, real `api`/`token`/`error` chain with
  `HttpTestingController`): demo URL when unset; configured URL; URL from `config.js`; `Authorization: Token
<jwt>` sent to the configured API with `withCredentials` false; 401 on `/user` does not call `purgeAuth`
  and is rethrown as `{ errors, status }`; 401 on `/articles/feed` calls `purgeAuth` once.

## Commands (from the repo folder; Node 22, bun and Node 20 are not in the image)

- Unit tests: `fnm exec --using 22 npx vitest run`
- Format: `fnm exec --using 22 npx prettier --check "**/*.{ts,html,css,json,md}" "!realworld/**"`
- Build: `git submodule update --init realworld` then `fnm exec --using 22 npx ng build`

## Runs

1. Before any change: 6 files failed, no tests ran (`zone.js` not installed; see `research.md`).
2. After the test setup fix only: 6 files passed, 180 tests passed.
3. New specs first, with a stub `api-url.ts` whose `resolveApiUrl` always returned the default and the
   interceptor still hard-coded: 12 failed, for the right reason, e.g.
   `Expected one matching request for criteria "Match URL: http://localhost:8080/api/tags", found none.
Requests received are: GET https://api.realworld.show/api/tags.` and
   `expected 'https://api.realworld.show/api' to be 'http://localhost:8080/api'`. The default-value tests
   passed (as they should: unset must keep today's behaviour).
4. With the change: 8 files passed, 200 tests passed.
5. Format check: "All matched files use Prettier code style!"
6. Build: succeeded. `dist/angular-conduit/browser/config.js` exists with the source content, and
   `index.html` has `<script src="config.js">` before `<script src="main-….js" type="module">`. `dist/` removed
   afterwards (git-ignored anyway). The `realworld` submodule stays checked out at the pinned commit.

## Contract tests

- No `contract.md` in this run folder (plan: a copy would be reformatted by Prettier and change its hash), so
  no hash test. The contract is the API repo's round 3, sha256 `267c9b37…db1d` (see `plan.md`).
- The consumer-side contract points run in the interceptor spec against the mocked HTTP layer: default
  `apiUrl` (§2), local `http://localhost:8080/api` (§2), `Authorization: Token <jwt>` and no credentials (§3),
  and the §4b 401 example body `{"errors":{"token":["is missing"]}}` passing through the error interceptor.
  The CORS examples (§4a, §4b headers) are the browser's and the API's job and can't run here.

## Deviations from the plan

- None in scope. The optional manual browser check was not done: no browser is installed in the image
  (no Playwright Chromium, no system Chrome).
- Not applicable: the request-validation, concurrency and cleanup steps of the implement skill (no handler,
  no lasting change, no concurrent writes in this change).
