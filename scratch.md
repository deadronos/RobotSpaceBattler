# Scratch: what to work on next

_Updated for the v2 Overhaul (`overhaul/v2-rewrite`)._

## Completed in v2 Overhaul

- **Blender 3D Asset Pipeline:** 8 unified `.glb` models (4 distinct robot classes + 4 hero arena props) generated via `scripts/blender/generate_assets.py`.
- **4 Themed Arenas:** Reactor Core, Docking Bay 09, Orbital Trench, and Slag Foundry — each with unique layouts, PBR deck plating, lighting rigs, and timed environmental hazards.
- **Clean Deterministic ECS Rewrite:** Fixed 60 Hz `BattleEngine`, Mulberry32 `SeededRng`, zero team-order bias (`tick % 2`), swept projectile/splash/railgun/heal combat, and role-aware tactical AI.
- **Upgraded Renderer & HUD:** Team-tinted GLB robots with walk/hover/recoil/hit-flash animation, instanced combat VFX, selective bloom, 1-click arena switcher, camera presets, colorblind-safe palette, and post-match MVP/telemetry modal.

## Next Priorities

1. **Refresh Playwright E2E specs (`playwright/tests/`):** Update smoke and accessibility specs to target the v2 HUD, arena switcher, and GLB load assertions.
2. **Pre-match Team Builder:** Let players customize squad compositions (choose roles/counts per team) and formations before launching a match.
3. **Web Audio Combat SFX:** Procedural or lightweight synthesized laser, railgun, explosion, heal-beam, and hazard-telegraph audio with mute toggle.
4. **Tactical Abilities / Ultimates:** Per-role charge abilities (Tank energy barrier, Assault dash, Sniper EMP shot, Medic AoE heal pulse).
5. **More Arenas:** Zero-G Asteroid Deck (low-gravity jump pads) and Cryo Vault (sliding blast doors).
