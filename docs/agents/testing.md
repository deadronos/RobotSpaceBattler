# Testing and verification (v2)

## Layout

- **Unit & simulation tests:** `tests/simulation/`
  - `determinism.test.ts` — verifies bit-for-bit identical match snapshots for identical seeds, clean execution across all 4 arenas without NaN coordinates, pause freezing, and victory + auto-restart lifecycle.
  - `collision.test.ts` — verifies circle-vs-AABB resolution, segment-vs-AABB intersection, line-of-sight occlusion, and point-to-segment distance.
  - `arenas.test.ts` — verifies all 4 arenas have valid mirrored spawns, props, hazards, and zero spawn/collider overlaps.
- **E2E tests:** `playwright/tests/`. Output goes to `test-results/` (gitignored).

## Vitest Projects

`vitest.config.ts` defines two projects:
- `node`: fast pure-simulation tests (`tests/**/*.test.ts`).
- `jsdom`: DOM/React tests (`*.tsx`, `tests/ui/`, `tests/visuals/`).

## Commands

| Command | Purpose |
| --- | --- |
| `npm test` | Run all Vitest tests |
| `npm run test:watch` | Watch mode |
| `npm run test:coverage` | Run tests with V8 coverage |
| `npm run lint` | `oxlint --deny-warnings` + 300-line source-size check |
| `npm run format:check` | Verify `oxfmt` formatting |
| `npm run typecheck` | TypeScript strict check (`tsc --noEmit`) |
| `npm run build` | Production Vite build |

## Determinism Rules

- Simulation code must never call `Math.random()` or `Date.now()`. Use `SeededRng` (`src/simulation/prng.ts`) and `world.elapsedMs`.
- Always test behavior changes with seeded headless `BattleEngine` steps (`engine.stepFixed(FIXED_DT_MS)`).
