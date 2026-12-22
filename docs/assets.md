# Assets & Blender GLB Pipeline (v2)

All 3D robot and hero arena prop models in `public/models/` are generated reproducibly by
`scripts/blender/generate_assets.py` using headless Blender and exported as binary glTF 2.0 (`.glb`).

## Regenerating Assets

```bash
/Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/generate_assets.py
```

## Exported Assets (`public/models/`)

- **Robots** (4 distinct combat silhouettes):
  - `robot_assault.glb` — agile combat mech with twin-barrel pulse rifle and forearm shield
  - `robot_tank.glb` — heavy armored juggernaut with dual shoulder siege cannons
  - `robot_sniper.glb` — tall recon stalker with swept sensor fins and long-barrel railgun
  - `robot_medic.glb` — hovering support drone with turbine skirt, medical cross, and repair halo
- **Hero Arena Props**:
  - `prop_reactor_core.glb` — central plasma column with containment rings and stabilizer fins
  - `prop_cargo_crate.glb` — industrial ribbed shipping container with hazard band
  - `prop_cover_pillar.glb` — octagonal bulkhead pillar with glowing conduit rings
  - `prop_foundry_furnace.glb` — heavy thermal forge stack with molten vents

## Coordinate & Scale Contract

- **Units:** 1 Blender unit = 1 Three.js world unit = 1 metre.
- **Origin / Pivot:** Centered on X/Z with feet/base resting at `y = 0`.
- **Orientation:** Built facing `-Y` in Blender so Blender's glTF Y-up exporter maps forward cleanly to `+Z` in Three.js.
- **Mesh Merging:** Each asset is joined into a single multi-material mesh before export to minimize draw calls and file size (~26 KB–149 KB per GLB).

## Material Naming Contract (Team Tinting)

Robot models use two special material prefixes that `src/components/scene/RobotLayer.tsx` clones and tints at runtime:

- `TeamPrimary` — neutral light base in the GLB; tinted per team (Crimson/Cobalt or colorblind-safe Amber/Azure) and flashed white on hit.
- `TeamGlow` — HDR emissive visor, core, and weapon rails (`toneMapped = false`) tinted to the active team's glow color for selective bloom.
- Structural materials (`HullDark`, `HullMid`, `MetalLight`, `WeaponDark`) remain untinted PBR metals.
