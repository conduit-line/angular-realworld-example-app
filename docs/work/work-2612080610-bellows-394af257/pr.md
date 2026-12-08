# feat: configurable API base URL via runtime config.js (#1)

## What changed

- `src/config.js` (new) sets `window.__CONDUIT_CONFIG__.apiUrl`. `index.html` loads it before the app, and
  `angular.json` copies it next to `index.html` in the build. A built app can be pointed at another API by
  editing that one file, without rebuilding.
- `src/app/core/config/api-url.ts` (new) resolves the setting into an `API_URL` injection token:
  - unset, `null`, blank or missing file → the public demo API `https://api.realworld.show/api` (no change for
    anyone who doesn't set it);
  - a string → trimmed, trailing `/` removed;
  - any other type → an error.
- `api.interceptor.ts` prefixes requests with `API_URL` instead of the hard-coded demo URL.
- `app.config.ts` reads `API_URL` at the start of the app initializer, so a bad value stops start-up with the
  error in the console instead of failing each request. (Without that, a logged-in user's `/user` call read
  the error as "server down" and retried forever.)
- `README.md`: a "Using your own API" section, including how to run with the Conduit Go API on
  `http://localhost:8080/api`.
- Unit-test setup fixed: `src/test-setup.ts` and the 6 existing specs no longer import `zone.js` (not a
  dependency; the app is zoneless), and the specs no longer call `initTestEnvironment` a second time. No new
  dependency; `package.json` and `bun.lock` are unchanged.
- New tests: `api-url.spec.ts` (14), `api.interceptor.spec.ts` (6), `app.config.spec.ts` (2).

## Why

The web app could only talk to the public demo API, which blocked local development and our own
environments (issue #1). The API side (CORS) is in conduit-line/golang-gin-realworld-example-app#3.

## How it was tested

Run with Node 22 and npm (bun and Node 20 were not available where this was built):

- `npx vitest run` → 9 files, 202 tests passed. On `main` the unit tests did not run at all (see Already
  broken).
- The new tests were written first and failed for the right reason: requests still went to
  `https://api.realworld.show/api/...`. The start-up test failed with "expected [Function] to throw an error".
- Mutation probes (each part of the fix broken in turn): hard-coded URL 5 failed; no trailing-slash removal
  6; wrong type falls back 3; no start-up check 1; blank not defaulted 2.
- `npx prettier --check "**/*.{ts,html,css,json,md}" "!realworld/**"` → clean.
- `npx ng build` → succeeds. `dist/angular-conduit/browser/config.js` is present, and `index.html` loads it
  before `main-*.js`.

## Look at closely

- **CI does not run the unit tests.** No workflow runs `vitest`, and this change could not touch
  `.github/workflows/`. Please add a job (`bun install`, then `bunx vitest run`), for example next to
  `lint.yml`.
- **Not tried in a real browser** (none was available). To check by hand: set `apiUrl` in `src/config.js` to
  `http://localhost:8080/api`, start the Go API (`go run hello.go`) and `bun run start`, then confirm in the
  network tab that requests go to port 8080 and the app works logged in and out.
- Tests and build were run with Node 22 and npm, not bun.
- The `realworld` submodule pointer is unchanged.

## Accepted as is

- A non-string `apiUrl` stops start-up with `window.__CONDUIT_CONFIG__.apiUrl must be a string, …`.
- `config.js` has no content hash, so a host or browser may cache an old copy after an edit.
- On hosts that serve `index.html` for unknown paths, a deleted `config.js` logs a script syntax error. The app
  still uses the demo API.
- `src/config.js` is tracked, so a developer's local `apiUrl` could be committed by mistake.
- No test checks the contract file's hash; the contract is referenced (below), not copied.
- Already the case before: `src/test-setup.ts` prints two `console.log` lines on every test run.

## Already broken

On `main`, `vitest` ran no tests: all 6 files failed because `zone.js` is not installed. With `zone.js`
installed, all 180 tests were skipped with "Cannot set base providers because it has already been called".
This PR fixes both.

## Other side

conduit-line/golang-gin-realworld-example-app#3 (CORS, `CORS_ALLOWED_ORIGINS`, default
`http://localhost:4200`). Agreed contract: that repo, branch `ps/run-2612080504-4e1fe430e607`,
`docs/work/work-2612080504-bellows-4e1fe430/contract.md`, round 3, sha256
`267c9b3720b41c3bacfdaa0af01ffafd3a80e9edd869d3dc24ac03b06d99db1d`.

Closes #1

## Go/no-go

**Go**, accepting the items under "Look at closely" and "Accepted as is" as they are. Source: person's answer
(accepted the recommendation), 2026-12-08T06:29:41Z, flare `9d78e5d9-0c84-424f-bb1a-7dc31bc80b4c`.

## Questions raised in this repository during the run

1. Commit, flare `9d78e5d9-…`, go/no-go → Go (person's answer, accepted the recommendation, 2026-12-08T06:29:41Z).

No other flare was raised in this run; no gaps. The config mechanism decision comes from the first run of this issue
(person's answer, 2026-12-08T05:51:38Z).
