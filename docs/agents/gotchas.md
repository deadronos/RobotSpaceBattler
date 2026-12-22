# Gotchas (v2)

Short, learned lessons for the v2 codebase. Append new ones as they come up.

- **Blender GLB forward axis:** Blender's glTF exporter maps `+Y` to `-Z` when Y-up is enabled. Build models facing `-Y` in Blender (`scripts/blender/generate_assets.py`) so they face `+Z` in Three.js and align with `Math.atan2(dx, dz)`.
- **React Compiler immutability in `useFrame`:** `oxlint` enforces React Compiler immutability rules. Do not mutate objects returned from `useMemo` or `useRef` arrays directly inside `useFrame`/`useEffect` closures—delegate Three.js material mutations to module-level helpers (see `applyMaterialTint` and `applyHitFlash` in `src/components/scene/RobotLayer.tsx`).
- **300-line hard limit:** `npm run lint` runs `scripts/check_source_size.js` and fails if any `.ts`/`.tsx`/`.js` file exceeds 300 lines. Split visual sublayers (e.g., `HazardZones.tsx` out of `ArenaScene.tsx`) by responsibility.
- **No physics engine:** Movement, cover sliding, line-of-sight, and swept projectile hits use lightweight 2D AABB/segment math in `src/simulation/collision.ts`.
- **Zero team-order bias:** `aiSystem` and `combatSystem` alternate robot iteration order every tick (`world.tick % 2`) so neither team gets a first-mover advantage.
- **Hazard floor layering:** Render hazard rings and discs with `depthWrite={false}` at distinct Y offsets (`0.04` and `0.025`) to prevent z-fighting with the deck floor, and keep hazard radii clear of interior cover walls.
- **Selective bloom balance:** Keep wall trim emissive multipliers moderate (`~1.45`) with dark armored caps so arena geometry frames the battle without washing out the HUD.
- **Team identity beyond color:** Always source team colors and shape markers (`▲` / `●`) from `src/visuals/palette.ts` so both standard and colorblind-safe Okabe-Ito modes stay consistent across 3D models, VFX, and HUD.
- **Speed must not alter step size:** `BattleEngine.advanceFrame` scales accumulator input and substep budget by `speed`, always calling `stepFixed(FIXED_DT_MS)` so a seed replays identically at any speed.
