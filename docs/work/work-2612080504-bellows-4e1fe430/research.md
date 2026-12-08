# Research: configurable API URL (web app side of issue #1)

## Issue points

- Web app sends every request to the public demo API; base URL is hard-coded, no way to change it.
- API has no CORS: `OPTIONS /api/articles` with `Origin: http://localhost:4200` returns 404 (API side, peer repo).
- Want: configurable base URL (demo API default); API CORS for the web app's origin; agreed names/defaults
  and token header; READMEs on running both; tests on both sides. Open: which origins, configurable or not.
- Confirmed from code: no config input exists (see Where). GitHub issue read failed (tool server
  unreachable); worked from the issue text in the run goal.

## Where (file:line)

- `src/app/core/interceptors/api.interceptor.ts:4` — prefixes every request with `https://api.realworld.show/api`.
- `src/app/app.config.ts:141` — interceptor order `apiInterceptor, tokenInterceptor, errorInterceptor`.
- `src/app/core/interceptors/token.interceptor.ts:10` — sends `Authorization: Token <jwt>`.
- `src/app/core/interceptors/error.interceptor.ts:54` — `endsWith('/user')` on the prefixed URL (keep it working).
- `src/app/core/auth/services/jwt.service.ts:6` — token kept in `localStorage['jwtToken']` (no cookies).
- Services call relative paths, e.g. `src/app/core/auth/services/user.service.ts:81,90,159`,
  `src/app/features/article/services/articles.service.ts:21-52`, `tags.service.ts:11`.
- No `src/environments/` and no `fileReplacements`/`define` in `angular.json:13-55`; no runtime config file.
- `README.md:15-25` — no word on the API URL or a local API. `playwright.config.ts:12-20` — e2e uses demo API.

## What the spec says

- `realworld/` submodule is not checked out (empty). Per the RealWorld API spec: endpoints under `/api`,
  auth header `Authorization: Token jwt.token.here`, JSON bodies. So CORS must allow headers `Authorization`
  and `Content-Type`, methods GET/POST/PUT/DELETE/OPTIONS; no cookies, so no credentials. The spec says
  nothing about CORS or how a client picks its API URL.

## Tests today

- `bun` is not installed; Node 20 (per the fnm shim) is not in the image, so ran with Node 22 (inside
  `engines: >=20.11.1`): `fnm exec --using 22 npm install --ignore-scripts` then `npx vitest run`.
- Result: 6 files, 0 tests run. `src/test-setup.ts:1-2` imports `zone.js`, which is not a dependency.
  With `zone.js` added temporarily (`--no-save`): 6 suites fail, 180 skipped — "Cannot set base providers
  because it has already been called": each spec (e.g. `jwt.service.spec.ts:13`) calls
  `initTestEnvironment` again after `test-setup.ts:10`. Unit tests are broken before this change.
- CI (`.github/workflows/*`) runs format check, build and e2e only, never `vitest`. `ng build` needs the submodule.

## Sides touched

- Both. Web app: configurable base URL + README + tests. API: CORS + README + tests. The API repo
  (`26da56a2-…`) is already in `roster` in `run.json`, so no research request was sent.

## Surprises

- Unit test harness is broken; new tests need a minimal fix. App is zoneless (`app.config.ts:139`) yet
  test setup loads zone.js.
- A dev-server proxy (`proxy.conf.json`) would avoid CORS locally only; the issue asks for CORS on the API.

## Open questions (for plan)

1. Config mechanism: build-time (`environment.ts` + `fileReplacements`, or `define` via `ng build --define`)
   vs runtime (`/config.json` or `window` global read at startup, so one build serves many environments).
2. Setting name (e.g. `apiUrl`), includes `/api`? (default `https://api.realworld.show/api`), trailing `/`.
3. Allowed origins on the API: fixed list, configurable env var (name?), default (e.g.
   `http://localhost:4200`) and whether `*` is ever allowed. Needs a person's decision.
4. Token header: keep `Authorization: Token <jwt>` (spec); API must accept it and allow it in CORS.
5. Fix the broken unit-test harness here (needed for new tests)? Add `vitest` to CI?
