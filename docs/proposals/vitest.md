# Opt-in Pilot: Vitest

This PR is an independent, **opt-in** pilot for **Vitest** against `dev` (split from #141 as requested in #125 and #141).

## Changes addressing PR #141 feedback

- **No `node:test` alias or shim.** Removed `tests/vitest/node-test-shim.mjs` and the `node:test` alias from `vitest.config.js` so Vitest never replaces or wraps the Node test API.
- **Existing Node tests untouched.** `tests/platform/custom-fit-worker.test.mjs`, `tests/platform/leg-atlas.test.mjs`, and `tests/app/head-scale.test.mjs` remain unmodified and continue running exclusively under `node --test`.
- **No duplicated `test:public` list.** Removed `test:vitest:public` and `test:vitest:all`. `vitest.config.js` only includes `tests/vitest/**/*.spec.{js,mjs,ts,tsx}`.
- **No CI changes.** `.github/workflows/ci.yml` is untouched while Vitest is evaluated.

## Why Vitest (native Vite example)

`tests/vitest/pilot.spec.mjs` tests TypeScript modules that rely on Vite's `@/lib` and `@/editor` path aliases without executing `vite.config.js`'s dev-server setup:

- `cn` from `@/lib/utils` (`src/app/nixie/vfx-editor/lib/utils.ts`)
- `colorClipboard` from `@/editor/components/colorClipboard` (`src/app/nixie/vfx-editor/editor/components/colorClipboard.ts`) — verifies snapshot state, subscriber notifications, default alpha (`1`), and unsubscribe behavior using `vi.fn()`.

## Usage

- `npm run test:vitest` — runs `vitest run` over `tests/vitest/**/*.spec.{js,mjs,ts,tsx}`
- `npm run test:watch` — interactive watch mode for local iteration
- `npm test` and `npm run test:public` remain on `node --test`.

## Verification on current `dev`

- `npm run test:vitest`: **1 file, 2 tests passed** in **230 ms** (tests: `5 ms`, Vitest `v5.1.2`, Windows, Node `v26.13.1`).
- `node --test tests/app/head-scale.test.mjs tests/platform/custom-fit-worker.test.mjs tests/platform/leg-atlas.test.mjs`: **4/4 passed** in **187.59 ms**.
- `npm run licenses:check`: passed (`devDependencies` excluded from `public/licenses/Dependencies.txt`).
- `npm run packages:audit -- --source-only`: passed.

## Scope & configuration

- **`vitest.config.js`:** Standalone config mirroring `@/editor`, `@/lib`, and `esbuild.jsx: 'automatic'` (does not import `vite.config.js`).
- **`package.json` / `package-lock.json`:** Adds `vitest` (`^5.1.2`) as a `devDependency` and two opt-in scripts (`test:vitest`, `test:watch`).
