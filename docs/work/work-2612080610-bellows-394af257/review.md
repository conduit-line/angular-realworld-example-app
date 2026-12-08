# Review: configurable API URL (web app side of issue #1)

Diff reviewed: `origin/main..HEAD` plus the working tree (the platform committed earlier phases already).

## Issue points checked

- API base URL configurable: yes, `apiUrl` in `src/config.js` → `API_URL` → `api.interceptor.ts`.
- Demo API stays the default: yes; unset, `null`, blank or missing `config.js` → `https://api.realworld.show/api`.
- Names and defaults match the contract (round 3, sha256 `267c9b37…db1d`; API branch still at `14eb2ed`, so no
  drift): `apiUrl` with `/api`, no trailing `/`; local `http://localhost:8080/api`; `Authorization: Token <jwt>`;
  no `withCredentials`. No `CONTRACT-DRIFT` message needed.
- README says how to run the two together: yes, "Using your own API", linking the API README section.
- Tests for the new behaviour: yes (22 new tests). No change under `.github/workflows/`.
- Must hold (plan.md): every row has a passing test, plus the build check for `config.js` in the output.

## Mutation probe

Each fix part broken on purpose, full suite run, then restored (a throwaway script, not in the repo):

| Change made                                        | Result        | A test that failed                                                |
| -------------------------------------------------- | ------------- | ----------------------------------------------------------------- |
| interceptor hard-codes the demo URL again          | 5 of 202 fail | `apiInterceptor > should send requests to the configured API URL` |
| trailing-slash removal dropped                     | 6 of 202 fail | `apiInterceptor > should read the API URL from config.js`         |
| non-string `apiUrl` falls back instead of throwing | 3 of 202 fail | `resolveApiUrl > should throw … when apiUrl is a number`          |
| start-up `inject(API_URL)` removed (fix F1 below)  | 1 of 202 fail | `appConfig > should fail start-up, not each request, …`           |
| blank `apiUrl` not defaulted                       | 2 of 202 fail | `resolveApiUrl > should use the default when apiUrl blank`        |

## Suite result

- `fnm exec --using 22 npx vitest run` → 9 files, 202 tests passed.
- `fnm exec --using 22 npx prettier --check "**/*.{ts,html,css,json,md}" "!realworld/**"` → clean.
- `fnm exec --using 22 npx ng build` → succeeded; `config.js` in the output; `dist/` removed afterwards.
- Already broken before this change (fixed by it): the unit-test setup (`zone.js` missing, double
  `initTestEnvironment`): 6 files failed, 0 tests ran on `main`.

## Findings

1. **A wrong-type `apiUrl` did not stop the app.** `API_URL` was first read inside the interceptor, so the error
   came per request. With a stored token, `UserService.getCurrentUser` read it as "server down" (no status) and
   retried every 2–16 s forever, swallowing the error; other pages showed nothing. The plan promised a loud
   failure. **Fixed:** `app.config.ts` resolves `API_URL` first in the app initializer, so `bootstrapApplication`
   rejects and `main.ts` logs the error. Test `src/app/app.config.spec.ts` (failed first: "expected [Function] to
   throw an error"; now passes), plus a valid-URL start-up test.
2. Unit tests are not run in CI (no workflow runs `vitest`; workflows are off limits this run). → **For the
   reviewer** (PR text asks the team to add the job).
3. No real-browser check: no browser in the image. → **For the reviewer.**
4. Refused input: a non-string `apiUrl` (number, object) now fails start-up. No valid caller sends it (the
   setting is new; README and contract use strings). → **Accepted at go/no-go**, listed below.
5. Nits and riskless items → **Accepted at go/no-go**, below.

Not applicable: request handlers, identifiers, written data, concurrency (the change has none).

## For the reviewer

- Please add a CI job that runs the unit tests (`bun install` then `bunx vitest run`); this run could not touch
  `.github/workflows/`.
- Not tried in a real browser. To check by hand: set `apiUrl` in `src/config.js` to
  `http://localhost:8080/api`, run the Go API and `bun run start`, and see the requests go to port 8080.
- Tests and build were run with Node 22 and npm (bun and Node 20 are not in the image); `bun.lock` untouched.
- The `realworld` submodule was checked out locally for the build; no submodule pointer changed.

## Accepted at go/no-go

- A non-string `apiUrl` fails start-up with `window.__CONDUIT_CONFIG__.apiUrl must be a string, …` (finding 4).
- `config.js` has no content hash, so a host or browser may cache an old copy after an edit.
- Hosts that serve `index.html` for unknown paths: a deleted `config.js` logs a script syntax error; the app
  still uses the demo API.
- `src/config.js` is tracked; a developer's local `apiUrl` could be committed by mistake.
- No contract hash test: the contract is not copied into this run folder (Prettier would change its hash).
- Pre-existing: `src/test-setup.ts` logs two `console.log` lines on every test run.
