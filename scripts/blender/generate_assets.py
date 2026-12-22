"""
Procedural sci-fi 3D asset generator for RobotSpaceBattler v2.
Run with:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/blender/generate_assets.py

Exports Y-up, origin-at-feet, forward-along-+Z GLB models into public/models/:
  - robot_assault.glb
  - robot_tank.glb
  - robot_sniper.glb
  - robot_medic.glb
  - prop_reactor_core.glb
  - prop_cargo_crate.glb
  - prop_cover_pillar.glb
  - prop_foundry_furnace.glb
"""

import math
import os
import bpy

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
REPO_ROOT = os.path.abspath(os.path.join(SCRIPT_DIR, "..", ".."))
OUT_DIR = os.path.join(REPO_ROOT, "public", "models")
os.makedirs(OUT_DIR, exist_ok=True)


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_material(name, base_color, metallic=0.5, roughness=0.45, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.get(name)
    if mat is None:
        mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def create_palette():
    return {
        # White base so Three.js can cleanly tint per team without muddying colors
        "team_primary": make_material("TeamPrimary", (0.92, 0.94, 0.98), metallic=0.55, roughness=0.35),
        "team_glow": make_material(
            "TeamGlow", (1.0, 1.0, 1.0), metallic=0.1, roughness=0.2,
            emission=(1.0, 1.0, 1.0), emission_strength=3.5
        ),
        "hull_dark": make_material("HullDark", (0.12, 0.14, 0.20), metallic=0.72, roughness=0.42),
        "hull_mid": make_material("HullMid", (0.26, 0.30, 0.38), metallic=0.65, roughness=0.38),
        "metal_light": make_material("MetalLight", (0.58, 0.64, 0.74), metallic=0.88, roughness=0.28),
        "weapon_dark": make_material("WeaponDark", (0.08, 0.09, 0.12), metallic=0.85, roughness=0.32),
        "glow_cyan": make_material(
            "GlowCyan", (0.1, 0.9, 1.0), metallic=0.1, roughness=0.2,
            emission=(0.15, 0.92, 1.0), emission_strength=4.5
        ),
        "glow_amber": make_material(
            "GlowAmber", (1.0, 0.55, 0.1), metallic=0.1, roughness=0.2,
            emission=(1.0, 0.45, 0.08), emission_strength=4.2
        ),
        "glow_magenta": make_material(
            "GlowMagenta", (1.0, 0.15, 0.65), metallic=0.1, roughness=0.2,
            emission=(1.0, 0.12, 0.62), emission_strength=4.0
        ),
        "hazard_yellow": make_material("HazardYellow", (0.92, 0.68, 0.12), metallic=0.3, roughness=0.5),
    }


def apply_bevel(obj, width=0.03, segments=2):
    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = width
    mod.segments = segments
    mod.limit_method = "ANGLE"
    mod.angle_limit = math.radians(32)


def add_box(name, loc, scale, mat, rot=(0, 0, 0), bevel=0.025):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        apply_bevel(obj, width=bevel, segments=2)
    obj.data.materials.append(mat)
    return obj


def add_cylinder(name, loc, radius, depth, mat, rot=(0, 0, 0), vertices=16, bevel=0.015):
    bpy.ops.mesh.primitive_cylinder_add(
        vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    if bevel > 0:
        apply_bevel(obj, width=bevel, segments=2)
    obj.data.materials.append(mat)
    return obj


def add_cone(name, loc, r1, r2, depth, mat, rot=(0, 0, 0), vertices=12):
    bpy.ops.mesh.primitive_cone_add(
        vertices=vertices, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_sphere(name, loc, radius, mat, scale=(1, 1, 1), segments=16, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=segments, ring_count=rings, radius=radius, location=loc
    )
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj


def finalize_and_export(filename, forward_rot_z=0.0):
    # Apply modifiers, rotate so +Y in Blender becomes +Z in glTF (Blender glTF exporter maps +Y -> -Z by default,
    # so models built facing -Y in Blender export facing +Z in Three.js).
    objs = [o for o in bpy.context.scene.objects if o.type == "MESH"]
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    for o in objs:
        bpy.context.view_layer.objects.active = o
        for mod in list(o.modifiers):
            bpy.ops.object.modifier_apply(modifier=mod.name)

    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    bpy.context.active_object.name = os.path.splitext(filename)[0]
    bpy.ops.object.shade_auto_smooth() if hasattr(bpy.ops.object, "shade_auto_smooth") else None

    if forward_rot_z != 0.0:
        bpy.ops.object.select_all(action="SELECT")
        bpy.ops.transform.rotate(value=forward_rot_z, orient_axis="Z")
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=False)

    out_path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        use_selection=False,
        export_yup=True,
        export_apply=True,
        export_materials="EXPORT",
    )
    print(f"Exported {out_path} ({os.path.getsize(out_path)} bytes)")


# Note: In Blender coords (Z up, -Y is forward so Three.js +Z is forward after glTF Y-up conversion).

def build_robot_assault():
    clear_scene()
    p = create_palette()

    # Feet & legs
    for sx in (-0.28, 0.28):
        add_box(f"foot_{sx}", (sx, -0.06, 0.08), (0.24, 0.42, 0.16), p["hull_dark"], bevel=0.02)
        add_box(f"shin_{sx}", (sx, 0.0, 0.36), (0.19, 0.22, 0.44), p["team_primary"], bevel=0.025)
        add_cylinder(f"knee_{sx}", (sx, -0.08, 0.56), 0.10, 0.18, p["metal_light"], rot=(0, math.pi / 2, 0), vertices=12)
        add_box(f"thigh_{sx}", (sx, 0.02, 0.78), (0.21, 0.24, 0.36), p["hull_mid"], bevel=0.02)

    # Pelvis & waist
    add_box("pelvis", (0, 0, 0.96), (0.64, 0.36, 0.20), p["hull_dark"], bevel=0.03)
    add_cylinder("waist", (0, 0, 1.12), 0.22, 0.22, p["metal_light"], vertices=12)

    # Armored torso + chest core
    add_box("torso", (0, -0.02, 1.44), (0.76, 0.54, 0.52), p["team_primary"], bevel=0.05)
    add_box("chest_plate", (0, -0.26, 1.48), (0.56, 0.14, 0.34), p["hull_dark"], rot=(math.radians(-12), 0, 0), bevel=0.02)
    add_box("chest_core", (0, -0.33, 1.48), (0.22, 0.06, 0.12), p["team_glow"], bevel=0.01)

    # Rear thruster pack
    add_box("backpack", (0, 0.34, 1.46), (0.50, 0.26, 0.44), p["hull_dark"], bevel=0.03)
    for sx in (-0.14, 0.14):
        add_cone(f"nozzle_{sx}", (sx, 0.44, 1.24), 0.09, 0.05, 0.20, p["metal_light"], rot=(math.radians(15), 0, 0))
        add_cylinder(f"thruster_glow_{sx}", (sx, 0.46, 1.16), 0.06, 0.04, p["team_glow"], vertices=10, bevel=0)

    # Shoulder pauldrons & arms
    for sx in (-0.54, 0.54):
        add_box(f"pauldron_{sx}", (sx, 0, 1.62), (0.32, 0.42, 0.28), p["team_primary"], rot=(0, math.radians(-14 if sx > 0 else 14), 0), bevel=0.04)
        add_cylinder(f"upper_arm_{sx}", (sx, 0, 1.34), 0.09, 0.32, p["hull_dark"], vertices=12)

    # Right arm: twin-barrel pulse rifle (points forward along -Y)
    add_box("rifle_body", (0.56, -0.34, 1.18), (0.18, 0.68, 0.20), p["weapon_dark"], bevel=0.02)
    add_cylinder("rifle_barrel_top", (0.56, -0.78, 1.22), 0.04, 0.42, p["metal_light"], rot=(math.pi / 2, 0, 0), vertices=10, bevel=0)
    add_cylinder("rifle_barrel_bot", (0.56, -0.74, 1.13), 0.035, 0.36, p["metal_light"], rot=(math.pi / 2, 0, 0), vertices=10, bevel=0)
    add_box("rifle_rail_glow", (0.56, -0.45, 1.29), (0.06, 0.44, 0.04), p["team_glow"], bevel=0)

    # Left arm: angled tactical forearm shield
    add_box("forearm_l", (-0.54, -0.18, 1.18), (0.16, 0.36, 0.16), p["hull_mid"], bevel=0.02)
    add_box("shield_l", (-0.68, -0.26, 1.24), (0.08, 0.48, 0.54), p["team_primary"], rot=(0, 0, math.radians(18)), bevel=0.02)
    add_box("shield_trim", (-0.72, -0.26, 1.24), (0.04, 0.10, 0.44), p["team_glow"], rot=(0, 0, math.radians(18)), bevel=0)

    # Head & visor
    add_box("head", (0, -0.02, 1.88), (0.36, 0.38, 0.30), p["team_primary"], bevel=0.04)
    add_box("visor", (0, -0.21, 1.89), (0.30, 0.06, 0.10), p["team_glow"], bevel=0.01)
    add_box("crest", (0, 0.02, 2.06), (0.08, 0.32, 0.10), p["hull_dark"], bevel=0.015)

    finalize_and_export("robot_assault.glb")


def build_robot_tank():
    clear_scene()
    p = create_palette()

    # Wide heavy armored legs / treads
    for sx in (-0.48, 0.48):
        add_box(f"tread_{sx}", (sx, -0.04, 0.18), (0.38, 0.86, 0.34), p["hull_dark"], bevel=0.05)
        add_box(f"leg_armor_{sx}", (sx, 0.0, 0.56), (0.34, 0.42, 0.46), p["team_primary"], bevel=0.04)
        add_box(f"knee_guard_{sx}", (sx, -0.24, 0.56), (0.26, 0.12, 0.28), p["hull_mid"], bevel=0.02)

    # Heavy chassis / carapace
    add_box("pelvis", (0, 0, 0.84), (1.06, 0.64, 0.28), p["hull_dark"], bevel=0.04)
    add_box("torso_main", (0, -0.02, 1.32), (1.18, 0.84, 0.72), p["team_primary"], bevel=0.08)
    add_box("front_glacis", (0, -0.44, 1.28), (0.94, 0.18, 0.54), p["hull_dark"], rot=(math.radians(-16), 0, 0), bevel=0.03)
    add_box("core_grill", (0, -0.52, 1.32), (0.44, 0.06, 0.16), p["team_glow"], bevel=0.01)

    # Massive shoulder shields + twin siege cannon pods
    for sx in (-0.82, 0.82):
        add_box(f"shoulder_block_{sx}", (sx, 0.0, 1.56), (0.48, 0.76, 0.54), p["team_primary"], bevel=0.06)
        add_box(f"shoulder_trim_{sx}", (sx, -0.39, 1.56), (0.32, 0.04, 0.22), p["team_glow"], bevel=0)
        # Siege cannon barrel mounted under shoulder
        add_box(f"cannon_pod_{sx}", (sx * 1.02, -0.46, 1.22), (0.26, 0.62, 0.26), p["weapon_dark"], bevel=0.03)
        add_cylinder(f"cannon_barrel_{sx}", (sx * 1.02, -0.92, 1.22), 0.08, 0.52, p["metal_light"], rot=(math.pi / 2, 0, 0), vertices=14, bevel=0.01)

    # Recessed armored dome head
    add_cylinder("head_dome", (0, -0.06, 1.78), 0.30, 0.26, p["hull_dark"], vertices=12, bevel=0.03)
    add_box("cyclops_visor", (0, -0.34, 1.78), (0.34, 0.06, 0.10), p["team_glow"], bevel=0.01)

    # Rear reactor vents
    add_box("rear_pack", (0, 0.52, 1.34), (0.82, 0.30, 0.56), p["hull_dark"], bevel=0.04)
    for sx in (-0.24, 0.24):
        add_cylinder(f"exhaust_{sx}", (sx, 0.64, 1.66), 0.10, 0.34, p["metal_light"], rot=(math.radians(-20), 0, 0), vertices=10)

    finalize_and_export("robot_tank.glb")


def build_robot_sniper():
    clear_scene()
    p = create_palette()

    # Tall sleek digitigrade legs
    for sx in (-0.22, 0.22):
        add_box(f"foot_{sx}", (sx, -0.08, 0.06), (0.14, 0.34, 0.12), p["hull_dark"], bevel=0.015)
        add_box(f"lower_leg_{sx}", (sx, 0.04, 0.44), (0.11, 0.14, 0.66), p["hull_mid"], rot=(math.radians(10), 0, 0), bevel=0.015)
        add_box(f"upper_leg_{sx}", (sx, -0.04, 0.92), (0.15, 0.18, 0.44), p["team_primary"], rot=(math.radians(-12), 0, 0), bevel=0.02)

    # Slender torso & recon cape/fins
    add_box("pelvis", (0, 0, 1.12), (0.42, 0.28, 0.18), p["hull_dark"], bevel=0.02)
    add_box("torso", (0, -0.02, 1.50), (0.50, 0.36, 0.54), p["team_primary"], bevel=0.04)
    add_box("chest_sensor", (0, -0.21, 1.54), (0.18, 0.05, 0.18), p["team_glow"], bevel=0)

    # Swept-back sensor wings/antennae
    for sx in (-0.24, 0.24):
        add_box(
            f"fin_{sx}", (sx, 0.28, 1.88), (0.06, 0.42, 0.58),
            p["hull_dark"], rot=(math.radians(-30), math.radians(15 if sx > 0 else -15), 0), bevel=0.01
        )
    add_cylinder("antenna", (-0.18, 0.16, 2.24), 0.018, 0.62, p["metal_light"], vertices=8, bevel=0)

    # Asymmetric recon optics head
    add_box("head", (0, -0.04, 1.94), (0.28, 0.40, 0.26), p["hull_dark"], bevel=0.03)
    add_cylinder("scope_eye", (0.06, -0.26, 1.95), 0.08, 0.14, p["team_glow"], rot=(math.pi / 2, 0, 0), vertices=14, bevel=0)
    add_box("hood", (0, 0.02, 2.08), (0.32, 0.34, 0.08), p["team_primary"], bevel=0.015)

    # Long-barrel railgun with accelerator coils
    add_box("rail_receiver", (0.38, -0.28, 1.40), (0.14, 0.72, 0.18), p["weapon_dark"], bevel=0.02)
    add_box("rail_top", (0.38, -1.04, 1.45), (0.07, 1.10, 0.05), p["metal_light"], bevel=0.008)
    add_box("rail_bot", (0.38, -1.04, 1.35), (0.07, 1.10, 0.05), p["metal_light"], bevel=0.008)
    add_box("rail_core_glow", (0.38, -1.02, 1.40), (0.04, 1.04, 0.04), p["team_glow"], bevel=0)

    # Stabilizer left arm
    add_box("arm_l", (-0.34, -0.18, 1.40), (0.12, 0.40, 0.12), p["hull_mid"], bevel=0.015)

    finalize_and_export("robot_sniper.glb")


def build_robot_medic():
    clear_scene()
    p = create_palette()

    # Hovering turbine skirt base (floats cleanly above y=0)
    add_cone("hover_skirt", (0, 0, 0.42), 0.46, 0.30, 0.34, p["hull_dark"], vertices=16)
    add_cylinder("hover_ring", (0, 0, 0.28), 0.48, 0.08, p["team_glow"], vertices=20, bevel=0)
    add_cylinder("core_column", (0, 0, 0.80), 0.24, 0.56, p["metal_light"], vertices=14)

    # Rounded rescue torso
    add_sphere("torso_shell", (0, 0, 1.24), 0.42, p["team_primary"], scale=(1.05, 0.92, 1.05))
    add_box("front_panel", (0, -0.36, 1.24), (0.32, 0.10, 0.32), p["hull_dark"], bevel=0.02)
    # Glowing medical cross emblem on chest
    add_box("cross_v", (0, -0.42, 1.24), (0.07, 0.03, 0.22), p["team_glow"], bevel=0)
    add_box("cross_h", (0, -0.42, 1.24), (0.22, 0.03, 0.07), p["team_glow"], bevel=0)

    # Back repair halo ring
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.38, minor_radius=0.045, location=(0, 0.36, 1.42), rotation=(math.pi / 2, 0, 0)
    )
    halo = bpy.context.active_object
    halo.name = "medic_halo"
    halo.data.materials.append(p["team_glow"])

    # Dual articulated repair emitter arms
    for sx in (-0.50, 0.50):
        add_box(f"arm_mount_{sx}", (sx, -0.06, 1.28), (0.18, 0.28, 0.18), p["hull_mid"], bevel=0.02)
        add_cylinder(f"emitter_{sx}", (sx, -0.36, 1.24), 0.07, 0.40, p["metal_light"], rot=(math.pi / 2, 0, 0), vertices=12)
        add_cylinder(f"emitter_tip_{sx}", (sx, -0.58, 1.24), 0.08, 0.06, p["team_glow"], rot=(math.pi / 2, 0, 0), vertices=12, bevel=0)

    # Smooth visor dome head
    add_sphere("head_dome", (0, -0.02, 1.78), 0.26, p["team_primary"], scale=(1.0, 1.08, 0.92))
    add_sphere("visor_face", (0, -0.18, 1.78), 0.18, p["team_glow"], scale=(1.1, 0.6, 0.65))

    finalize_and_export("robot_medic.glb")


def build_prop_reactor_core():
    clear_scene()
    p = create_palette()

    # Armored octagonal pedestal
    add_cylinder("base_plinth", (0, 0, 0.45), 3.4, 0.9, p["hull_dark"], vertices=8, bevel=0.08)
    add_cylinder("base_trim", (0, 0, 0.92), 3.1, 0.14, p["glow_cyan"], vertices=8, bevel=0)

    # Central glowing plasma column
    add_cylinder("plasma_core", (0, 0, 4.2), 1.35, 6.6, p["glow_cyan"], vertices=20, bevel=0)

    # 3 containment rings
    for z in (2.2, 4.2, 6.2):
        bpy.ops.mesh.primitive_torus_add(major_radius=2.3, minor_radius=0.22, location=(0, 0, z))
        ring = bpy.context.active_object
        ring.name = f"ring_{z}"
        ring.data.materials.append(p["hull_mid"])

    # 4 vertical armored stabilizer fins
    for i in range(4):
        angle = i * (math.pi / 2) + math.pi / 4
        x = math.cos(angle) * 2.4
        y = math.sin(angle) * 2.4
        add_box(f"fin_{i}", (x, y, 4.1), (0.45, 1.1, 6.4), p["hull_dark"], rot=(0, 0, angle), bevel=0.04)
        add_box(f"fin_glow_{i}", (x * 1.12, y * 1.12, 4.1), (0.12, 0.12, 5.4), p["glow_magenta"], rot=(0, 0, angle), bevel=0)

    # Top crown cap
    add_cylinder("top_cap", (0, 0, 7.6), 2.5, 0.8, p["hull_dark"], vertices=8, bevel=0.08)
    add_cylinder("top_beacon", (0, 0, 8.15), 1.0, 0.3, p["glow_cyan"], vertices=12, bevel=0)

    finalize_and_export("prop_reactor_core.glb")


def build_prop_cargo_crate():
    clear_scene()
    p = create_palette()

    # Main container body (4m x 2.6m x 2.2m)
    add_box("crate_body", (0, 0, 1.1), (3.8, 2.4, 2.1), p["hull_mid"], bevel=0.06)
    # Corner structural ribs
    for sx in (-1.85, 1.85):
        for sy in (-1.15, 1.15):
            add_box(f"post_{sx}_{sy}", (sx, sy, 1.1), (0.28, 0.28, 2.22), p["hull_dark"], bevel=0.03)
    # Side reinforcement ribs
    for x in (-0.9, 0.0, 0.9):
        add_box(f"rib_{x}", (x, 0, 1.1), (0.22, 2.52, 1.9), p["hull_dark"], bevel=0.02)
    # Hazard stripe & status light
    add_box("hazard_band", (0, 0, 0.25), (3.92, 2.50, 0.24), p["hazard_yellow"], bevel=0.01)
    add_box("status_light", (0, -1.24, 1.85), (0.6, 0.06, 0.14), p["glow_amber"], bevel=0)

    finalize_and_export("prop_cargo_crate.glb")


def build_prop_cover_pillar():
    clear_scene()
    p = create_palette()

    add_cylinder("base", (0, 0, 0.35), 1.7, 0.7, p["hull_dark"], vertices=8, bevel=0.05)
    add_cylinder("shaft", (0, 0, 2.5), 1.25, 3.8, p["hull_mid"], vertices=8, bevel=0.04)
    add_cylinder("capital", (0, 0, 4.65), 1.65, 0.7, p["hull_dark"], vertices=8, bevel=0.05)
    for z in (1.4, 3.6):
        add_cylinder(f"neon_ring_{z}", (0, 0, z), 1.32, 0.14, p["glow_cyan"], vertices=8, bevel=0)

    finalize_and_export("prop_cover_pillar.glb")


def build_prop_foundry_furnace():
    clear_scene()
    p = create_palette()

    add_box("furnace_base", (0, 0, 0.7), (3.4, 3.4, 1.4), p["hull_dark"], bevel=0.08)
    add_cylinder("furnace_stack", (0, 0, 3.4), 1.35, 4.4, p["hull_mid"], vertices=12, bevel=0.05)
    for z in (2.0, 3.2, 4.4):
        add_cylinder(f"collar_{z}", (0, 0, z), 1.58, 0.24, p["hull_dark"], vertices=12, bevel=0.03)
    # Molten vents on all 4 sides
    for i in range(4):
        angle = i * (math.pi / 2)
        x = math.cos(angle) * 1.72
        y = math.sin(angle) * 1.72
        add_box(f"vent_{i}", (x, y, 0.8), (0.12, 1.4, 0.7), p["glow_amber"], rot=(0, 0, angle), bevel=0)
    add_cylinder("top_glow", (0, 0, 5.62), 1.05, 0.16, p["glow_amber"], vertices=12, bevel=0)

    finalize_and_export("prop_foundry_furnace.glb")


def main():
    build_robot_assault()
    build_robot_tank()
    build_robot_sniper()
    build_robot_medic()
    build_prop_reactor_core()
    build_prop_cargo_crate()
    build_prop_cover_pillar()
    build_prop_foundry_furnace()
    print("All 8 GLB assets generated successfully.")


if __name__ == "__main__":
    main()
