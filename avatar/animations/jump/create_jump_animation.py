"""Create a one-shot Jump animation for the repository's VRM armature in Blender.

Import avatar/models/sample_optimized.vrm with VRM Add-on for Blender, select the
imported armature, then run this script from Blender's Scripting workspace.
The script creates the action "Jump" and exports jump.glb beside the .blend file.
"""
import bpy
import math
import os
from mathutils import Matrix, Quaternion, Vector

ACTION_NAME = "Jump"
FPS = 30
DURATION = 1.36
OUTPUT_FILENAME = "jump.glb"
BONE_NAMES = (
    "J_Bip_C_Hips", "J_Bip_C_Chest",
    "J_Bip_L_UpperArm", "J_Bip_R_UpperArm",
    "J_Bip_L_UpperLeg", "J_Bip_R_UpperLeg",
    "J_Bip_L_LowerLeg", "J_Bip_R_LowerLeg",
    "J_Bip_L_Foot", "J_Bip_R_Foot",
)
TIMES = (0.0, 0.12, 0.28, 0.48, 0.68, 0.92, 1.10, 1.36)
HIP_OFFSETS = (0.0, -0.13, 0.04, 0.34, 0.43, 0.27, -0.08, 0.0)
THIGH_ANGLES = (0, 24, -7, -10, -9, -5, 16, 0)
SHIN_ANGLES = (0, -49, 13, 10, 9, 7, -32, 0)
ARM_ANGLES = (0, 3, 11, 24, 23, 16, 6, 0)
TORSO_ANGLES = (0, 5, -2, -5, -4, -2, 6, 0)
FOOT_ANGLES = (0, 0, -4, -12, -12, -7, 15, 0)


def find_armature():
    """Find the unique imported armature containing every required humanoid bone."""
    candidates = [
        obj for obj in bpy.data.objects
        if obj.type == "ARMATURE"
        and all(name in obj.pose.bones for name in BONE_NAMES)
    ]
    if len(candidates) != 1:
        raise RuntimeError(
            f"Expected one compatible VRM armature, found {len(candidates)}."
        )
    return candidates[0]


def set_rotation_key(pose_bone, frame, axis, degrees, base=None):
    """Insert a local-axis quaternion key relative to the supplied base rotation."""
    pose_bone.rotation_mode = "QUATERNION"
    base_rotation = base or Quaternion((1, 0, 0, 0))
    delta = Quaternion(Vector(axis), math.radians(degrees))
    pose_bone.rotation_quaternion = base_rotation @ delta
    pose_bone.keyframe_insert(
        data_path="rotation_quaternion", frame=frame, group=pose_bone.name
    )


def main():
    armature = find_armature()
    scene = bpy.context.scene
    scene.render.fps = FPS
    scene.frame_start = 1
    scene.frame_end = round(DURATION * FPS) + 1

    previous = bpy.data.actions.get(ACTION_NAME)
    if previous:
        bpy.data.actions.remove(previous)

    bpy.ops.object.select_all(action="DESELECT")
    armature.select_set(True)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode="POSE")

    for bone in armature.pose.bones:
        bone.location = (0, 0, 0)
        bone.rotation_mode = "QUATERNION"
        bone.rotation_quaternion = (1, 0, 0, 0)
        bone.scale = (1, 1, 1)

    # Relax both arms from the imported T-pose using the same armature-space
    # direction correction used by the idle animation workflow.
    bpy.context.view_layer.update()
    arm_bases = {}
    for name in ("J_Bip_L_UpperArm", "J_Bip_R_UpperArm"):
        bone = armature.pose.bones[name]
        current = (bone.tail - bone.head).normalized()
        side = 1.0 if name.startswith("J_Bip_L_") else -1.0
        target = Vector((side * 0.12, 0.0, -0.993)).normalized()
        delta = current.rotation_difference(target)
        pivot = bone.head.copy()
        transform = Matrix.Translation(pivot) @ delta.to_matrix().to_4x4() @ Matrix.Translation(-pivot)
        bone.matrix = transform @ bone.matrix
        bpy.context.view_layer.update()
        arm_bases[name] = bone.rotation_quaternion.copy()

    hips = armature.pose.bones["J_Bip_C_Hips"]
    chest = armature.pose.bones["J_Bip_C_Chest"]
    action = bpy.data.actions.new(ACTION_NAME)
    armature.animation_data_create()
    armature.animation_data.action = action
    base_hip_location = hips.location.copy()

    # Blender armatures are Z-up; convert the armature-space vertical axis
    # into the hips bone's local location coordinates before keyframing.
    vertical_local = hips.bone.matrix_local.to_3x3().inverted() @ Vector((0, 0, 1))

    for index, seconds in enumerate(TIMES):
        frame = 1 + round(seconds * FPS)
        scene.frame_set(frame)

        hips.location = base_hip_location + vertical_local * HIP_OFFSETS[index]
        hips.keyframe_insert(data_path="location", frame=frame, group=hips.name)

        set_rotation_key(chest, frame, (1, 0, 0), TORSO_ANGLES[index])

        for name, sign in (("J_Bip_L_UpperArm", -1), ("J_Bip_R_UpperArm", 1)):
            set_rotation_key(
                armature.pose.bones[name], frame, (0, 0, 1),
                ARM_ANGLES[index] * sign, arm_bases[name]
            )

        for name in ("J_Bip_L_UpperLeg", "J_Bip_R_UpperLeg"):
            set_rotation_key(
                armature.pose.bones[name], frame, (1, 0, 0), THIGH_ANGLES[index]
            )
        for name in ("J_Bip_L_LowerLeg", "J_Bip_R_LowerLeg"):
            set_rotation_key(
                armature.pose.bones[name], frame, (1, 0, 0), SHIN_ANGLES[index]
            )
        for name in ("J_Bip_L_Foot", "J_Bip_R_Foot"):
            set_rotation_key(
                armature.pose.bones[name], frame, (1, 0, 0), FOOT_ANGLES[index]
            )

    for curve in getattr(action, "fcurves", []):
        for key in curve.keyframe_points:
            key.interpolation = "BEZIER"
            key.handle_left_type = "AUTO_CLAMPED"
            key.handle_right_type = "AUTO_CLAMPED"

    bpy.ops.object.mode_set(mode="OBJECT")
    output_dir = os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.getcwd()
    output_path = os.path.join(output_dir, OUTPUT_FILENAME)
    bpy.ops.object.select_all(action="DESELECT")
    armature.select_set(True)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.export_scene.gltf(
        filepath=output_path,
        export_format="GLB",
        use_selection=True,
        export_animations=True,
        export_skins=True,
        export_morph=False,
        export_nla_strips=False,
        export_force_sampling=True,
        export_frame_range=True,
    )
    print(f"Created action: {ACTION_NAME}")
    print(f"Exported: {output_path}")
    print("Inspect joint axes and the landing pose before using the animation.")


if __name__ == "__main__":
    main()
