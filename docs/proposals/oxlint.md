# Opt-in Pilot: Oxlint

This PR is an independent, **opt-in** pilot for **Oxlint** against `dev` (split from #141 as requested in #125 and #141).

- **No CI changes.** `.github/workflows/ci.yml` is untouched while Oxlint is evaluated.
- **No Vitest files or test changes.** Existing `node --test` scripts and tests are untouched.
- **No bulk edits to `src/`.** Pre-existing baseline rules are temporarily set to `"warn"` so `npm run lint` exits `0`.

## Example finding on current `dev`

Running Oxlint with `oxc/const-comparisons` and `getter-return` promoted to errors flags two concrete issues on `origin/dev`:

1. **Redundant condition — `src/survey/slices.js:36` (`oxc/const-comparisons`):**
   ```js
   x > 0 && y < 1.11 && x > 0.31 && arm && !name.startsWith('thumb'),
   ```
   When `x > 0.31` is `true`, `x > 0` is always `true`, so the left-hand check has no effect.

2. **Implicit `undefined` return in getter — `src/automation/session.js:386` (`eslint(getter-return)`):**
   ```js
   get scanSignal(){
     if(active?.paired&&active.access==='control'&&active.capture&&active.files)return active.scans.signal
   },
   ```
   When pairing/permissions are inactive, the getter falls off the end instead of explicitly returning `undefined` (or `null`).

Reproduce either check directly with:

```sh
npx oxlint -D oxc/const-comparisons -D getter-return src/survey/slices.js src/automation/session.js
```

## Baseline on current `dev`

- `npm run lint -- --quiet`: **0 errors, 313 warnings** across **2,480 files** in **204 ms** (96 rules, 12 threads, Windows, Node `v26.13.1`).
- `npm run licenses:check`: passed (`devDependencies` excluded from `public/licenses/Dependencies.txt`).
- `npm run packages:audit -- --source-only`: passed.

## Scope & configuration

- **`.oxlintrc.json`:** Correctness-first config (`categories.correctness: "error"`, `env`: `browser`, `es2022`, `node`). Ignores `dist/**`, `output/**`, `node_modules/**`, and the generated Emscripten solver bundles `public/hair-solver/mesh_to_groom.js` and `public/hair-solver/mesh_to_groom_64.js`.
- **`package.json` / `package-lock.json`:** Adds `oxlint` (`^1.99.0`) as a `devDependency` and two opt-in scripts:
  - `npm run lint` — run Oxlint across the repo (exits `0` on current `dev`).
  - `npm run lint:fix` — apply safe autofixes locally.

## Follow-up (if adopted)

1. Decide which warnings to fix and promote back to `"error"` (starting with `oxc/const-comparisons`, `getter-return`, and `no-sparse-arrays`).
2. Add `npm run lint -- --quiet` to `.github/workflows/ci.yml` in a separate PR.
