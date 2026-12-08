# Research: configurable API URL (web app side of issue #1, second run)

## Issue points

- Every request goes to the demo API; base URL hard-coded (confirmed). API CORS: done in API PR #3.
- Want here: configurable base URL, demo API as default; names/defaults agreed with the API; README on running
  both together; unit tests for the new behaviour.
- New constraint for this run: change nothing under `.github/workflows/` (the first run's web app work was lost
  because the GitHub App cannot push workflow files). If CI should run unit tests, say so in the PR.
- GitHub issue read failed (tool server unreachable); worked from the issue text in the run goal.

## Where (file:line)

- `src/app/core/interceptors/api.interceptor.ts:4` prefixes every request with `https://api.realworld.show/api`.
- `src/app/app.config.ts:73` interceptor order `apiInterceptor, tokenInterceptor, errorInterceptor`;
  `app.config.ts:71` app is zoneless.
- `src/app/core/interceptors/token.interceptor.ts:10` sends `Authorization: Token <jwt>` (no cookies).
- `src/app/core/interceptors/error.interceptor.ts:40` checks `req.url.endsWith('/user')` on the prefixed URL.
- `src/app/core/auth/services/jwt.service.ts:6` token in `localStorage['jwtToken']`.
- Services call relative paths (e.g. `src/app/features/article/services/tags.service.ts:11`).
- `angular.json:21-34` build assets; no `src/environments/`. `README.md:15-25` says nothing about the API URL.

## What the spec says

- `realworld/` submodule is empty. RealWorld API: endpoints under `/api`, `Authorization: Token <jwt>`.
- Contract (API branch `ps/run-2612080504-4e1fe430e607`, `docs/work/work-2612080504-bellows-4e1fe430/contract.md`,
  round 3, sha256 `267c9b37…db1d`): `apiUrl`, default `https://api.realworld.show/api`, with `/api`, no trailing
  `/`; local API `http://localhost:8080/api`; API allows `http://localhost:4200` by default; no
  `withCredentials`; how `apiUrl` is set is ours to pick. README documents `apiUrl`, links the API README.

## Tests today

- No bun in the image; Node 20 not available, so Node 22 (inside `engines`):
  `fnm exec --using 22 npm install --ignore-scripts` then `fnm exec --using 22 npx vitest run`.
- Result: 6 files failed, no tests run (`src/test-setup.ts:1` imports `zone.js`, not a dependency).
  With `zone.js` installed temporarily (`--no-save`): 6 files failed, 180 tests skipped, "Cannot set base
  providers because it has already been called" (each spec, e.g. `jwt.service.spec.ts:13`, calls
  `initTestEnvironment` again after `test-setup.ts`). Broken before any change. No workflow runs `vitest`.

## Sides touched

- Both, but the API side is finished (PR #3); this run is web app only. No peer message (no API work).

## Surprises

- The first run's web app branch `ps/run-2612080504-4e1fe430e607` still holds its research, plan and
  contract (round 2). Its plan had decisions (person's answers, 2026-12-08T05:51:38Z): runtime `config.js`
  setting `window.__CONDUIT_CONFIG__.apiUrl`; add vitest to CI as `unit-tests.yml`. The second cannot be done
  now (no workflow changes).
- The API's contract moved to round 3 after that branch: sha256 `267c9b37…` vs the web app's agreed round 2
  `e3137bec…`. Only diff: the §4b 401 example body is now `{"errors":{"token":["is missing"]}}`. No effect on
  the web app (the error interceptor only reads `errors`).

## Open questions (for plan)

1. Config mechanism: reuse the first run's decision (runtime `config.js`), or ask again in this run?
2. Unit tests in CI: the earlier "add a workflow" decision is overridden by the no-workflows rule; PR text says
   so instead. Confirm no other CI route (e.g. a `package.json` script only).
3. Harness fix: drop zone.js and per-spec `initTestEnvironment` (no new dependency), or add `zone.js`.
4. Record round 3 as the contract this side builds against, and whether to copy it into this run folder.
