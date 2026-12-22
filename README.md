# Robot Space Battler (v2)

A 3D team-vs-team sci-fi auto-battler built with React 19, TypeScript (strict), React Three Fiber, Three.js, Miniplex ECS, and Zustand.

![Robot Space Battler v2](docs/images/screenshot.png)

Live demo: https://deadronos.github.io/RobotSpaceBattler/

## Highlights

- **Blender-Crafted 3D Models**: Custom beveled `.glb` models for all 4 combat classes (**Assault**, **Tank**, **Sniper**, **Medic**) and 4 hero arena props (**Reactor Core**, **Cargo Crate**, **Cover Pillar**, **Foundry Furnace**), generated reproducibly via `scripts/blender/generate_assets.py`.
- **4 Themed Sci-Fi Arenas**: Switch levels live (`1`–`4` or top arena pills), each with unique layouts, procedural PBR metallic deck plates, lighting rigs, and timed environmental hazards:
  - **Reactor Core** — symmetric cross cover + central plasma surge ring
  - **Docking Bay 09** — industrial cargo crate maze + alternating thruster vents
  - **Orbital Trench** — long 3-lane sniper canyon + slowing ion storm flanks
  - **Slag Foundry** — heavy industrial bulkheads, glowing furnace stacks + thermal vents
- **Deterministic Fixed-60 Hz ECS Simulation**: Seeded Mulberry32 PRNG, zero `Math.random()`/`Date.now()` in sim code, alternating team iteration (`tick % 2`) to eliminate team-order bias, swept projectile/splash/railgun/heal combat, and `0.5×`–`4×` speed controls.
- **Tactical HUD & Accessibility**: Live team strength bar, series score, camera presets (`Tactical`, `Cinematic`, `Overhead`), Okabe-Ito colorblind-safe palette toggle with shape badges (`▲` / `●`), and post-match MVP & combat telemetry modal.

## Getting Started

### Prerequisites

- Node.js `^22.22.2`, `^24.15.0` or `^26.0.0` (see `package.json#engines`)
- npm
- Optional: Blender 5.x (only needed to regenerate `.glb` assets from `scripts/blender/generate_assets.py`)

### Install & Run

```bash
npm install
npm run dev
```

Open `http://localhost:5173/RobotSpaceBattler/`.

### Controls

- **Orbit / Zoom**: Mouse drag & scroll wheel
- **`Space`**: Pause / Resume
- **`R`**: Reset match with a new seed
- **`1`–`4`**: Switch arena (`Reactor Core`, `Docking Bay 09`, `Orbital Trench`, `Slag Foundry`)
- **`Esc`**: Close stats modal

### Commands

- `npm run dev` — Vite dev server
- `npm run build` — Production build (`dist/`)
- `npm run preview` — Serve production build locally
- `npm run lint` — `oxlint --deny-warnings` + 300-line source-size gate
- `npm run format` / `npm run format:check` — `oxfmt`
- `npm run typecheck` — `tsc --noEmit`
- `npm test` / `npm run test:coverage` — Vitest unit tests

### Regenerating 3D Models in Blender

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/generate_assets.py
```

## Project Structure

- **`src/ecs/`**: Miniplex world (`world.ts`), fixed-step `BattleEngine` (`battleEngine.ts`), and systems (`aiSystem`, `combatSystem`, `hazardSystem`, `movementSystem`).
- **`src/simulation/`**: Pure types, `SeededRng`, role specs, 2D collision/LOS, and the 4 arena definitions (`arenas/`).
- **`src/components/scene/`**: R3F `<Canvas>`, `ArenaScene`, `HazardZones`, `RobotLayer`, and `CombatVfxLayer`.
- **`src/components/ui/`**: `TopHud`, `ControlDock`, and `VictoryModal`.
- **`src/visuals/`**: Team palettes (`palette.ts`) and procedural PBR deck textures (`textures.ts`).
- **`src/state/`**: Zustand UI store (`gameStore.ts`).
- **`public/models/`**: Exported Blender `.glb` robot and arena prop assets.

## Documentation

- [AGENTS.md](AGENTS.md) — conventions and commands for contributors and coding agents
- [docs/agents/](docs/agents/) — rules, architecture, tooling, testing, workflow, PRs, gotchas
- [docs/assets.md](docs/assets.md) — Blender 3D model pipeline & material contracts
- [docs/README.md](docs/README.md) — documentation index
- [scratch.md](scratch.md) — current priorities and roadmap
