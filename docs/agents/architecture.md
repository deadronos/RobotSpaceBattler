# Architecture and code map (v2 Overhaul)

## `src/`

| Path | What lives there |
| --- | --- |
| `main.tsx`, `App.tsx`, `index.css` | Entry point, keyboard shortcuts, app shell, dark-glass HUD styles |
| `ecs/world.ts`, `ecs/battleEngine.ts` | Miniplex ECS world and fixed-60 Hz deterministic `BattleEngine` |
| `ecs/systems/` | `aiSystem`, `combatSystem`, `hazardSystem`, `movementSystem` |
| `simulation/` | Pure simulation types, Mulberry32 `SeededRng`, role specs, 2D collision/LOS, and `arenas/` (4 themed levels) |
| `components/scene/` | `BattleCanvas`, `ArenaScene` (PBR deck, walls, hazards, Blender props), `RobotLayer` (Blender GLB robots), `CombatVfxLayer` |
| `components/ui/` | `TopHud` (scoreboard + arena selector), `ControlDock`, `VictoryModal` |
| `visuals/` | Team palettes (`palette.ts` with colorblind-safe Okabe-Ito mode) and procedural PBR deck textures (`textures.ts`) |
| `state/gameStore.ts` | Zustand UI store (selected arena, speed, camera preset, series score, periodic HUD snapshot) |

## Blender 3D Asset Pipeline (`scripts/blender/generate_assets.py`)

Run headless Blender to regenerate all 8 unified `.glb` models in `public/models/`:

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/generate_assets.py
```

- **Robots:** `robot_assault.glb`, `robot_tank.glb`, `robot_sniper.glb`, `robot_medic.glb`
  - Built with named `TeamPrimary` and `TeamGlow` materials so `RobotLayer` tints each robot cleanly per team (standard Crimson/Cobalt or colorblind-safe Amber/Azure) and drives hit-flash emissive pulses.
- **Arena Hero Props:** `prop_reactor_core.glb`, `prop_cargo_crate.glb`, `prop_cover_pillar.glb`, `prop_foundry_furnace.glb`

## Multi-Arena System (`src/simulation/arenas/`)

Single source of truth for both simulation collision/LOS/hazards and 3D rendering:

1. **Reactor Core (`reactor-core`):** Symmetric cross cover, central plasma reactor prop, pulsing plasma surge ring.
2. **Docking Bay 09 (`docking-bay`):** Industrial cargo crate clusters, warm amber floodlights, dual thruster exhaust vents.
3. **Orbital Trench (`orbital-trench`):** Three-lane sniper canyon, deep-space starfield, ion storm flank hazards.
4. **Slag Foundry (`foundry`):** Heavy industrial bulkheads, furnace stacks, three erupting thermal vents.

## Simulation Guarantees

- **Deterministic per seed:** `SeededRng` (Mulberry32) drives all jitter, targeting/strafing variation, and spread. No `Math.random()` or `Date.now()` in simulation code.
- **Zero team-order bias:** `aiSystem` and `combatSystem` alternate entity iteration order every tick (`tick % 2`).
- **Fixed 60 Hz timestep:** `BattleEngine.advanceFrame` scales accumulator input and substep budget by simulation speed (`0.5×`, `1×`, `2×`, `4×`). Pause freezes `tick`, `elapsedMs`, hazards, and combat cleanly.
