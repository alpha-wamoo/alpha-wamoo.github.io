"""Create a subtle, looping idle animation for the imported VRM armature.

Run this script in Blender after importing the target VRM with VRM Add-on for Blender.
The script creates an action named "Idle" and exports an armature-only GLB beside
the current .blend file (or to Blender's current working directory if unsaved).
"""
import bpy
import math
import os
from mathutils import Matrix, Quaternion, Vector

ACTION_NAME = "Idle"
FPS = 30
CYCLE_SECONDS = 4
START_FRAME = 1
END_FRAME = START_FRAME + FPS * CYCLE_SECONDS
OUTPUT_FILENAME = "idle.glb"

# Small, deliberately restrained motion. Values are degrees.
CHEST_BREATH_DEGREES = 1.2
UPPER_CHEST_BREATH_DEGREES = 0.7
HEAD_SWAY_DEGREES = 0.45
HIP_SWAY_DEGREES = 0.35

REQUIRED_BONES = (
    "J_Bip_C_Hips",
    "J_Bip_C_Spine",
    "J_Bip_C_Chest",
    "J_Bip_C_UpperChest",
    "J_Bip_C_Neck",
    "J_Bip_C_Head",
    "J_Bip_L_UpperArm",
    "J_Bip_R_UpperArm",
)


def find_target_armature():
    """Find the imported armature by the VRM model's known humanoid bone names."""
    candidates = [
        obj for obj in bpy.data.objects
        if obj.type == "ARMATURE"
        and all(name in obj.data.bones for name in REQUIRED_BONES)
    ]
    if len(candidates) != 1:
        raise RuntimeError(
            "Expected exactly one armature containing the target VRM bones; "
            f"found {len(candidates)}."
        )
    return candidates[0]


def pose_upper_arm_down(armature, bone_name):
    """Rotate an upper arm from its imported pose toward a relaxed downward pose."""
    pose_bone = armature.pose.bones[bone_name]
    bpy.context.view_layer.update()

    # PoseBone.head/tail are expressed in armature space, so use armature-local axes.
    armature_x = Vector((1.0, 0.0, 0.0))
    armature_z = Vector((0.0, 0.0, 1.0))
    side = 1.0 if bone_name.startswith("J_Bip_L_") else -1.0

    target_direction = (
        armature_x.normalized() * (side * 0.12)
        - armature_z.normalized() * 0.993
    ).normalized()

    current_direction = (pose_bone.tail - pose_bone.head).normalized()
    delta = current_direction.rotation_difference(target_direction)
    pivot = pose_bone.head.copy()

    # Apply the direction correction in armature space while keeping the shoulder pivot fixed.
    transform = (
        Matrix.Translation(pivot)
        @ delta.to_matrix().to_4x4()
        @ Matrix.Translation(-pivot)
    )
    pose_bone.matrix = transform @ pose_bone.matrix
    bpy.context.view_layer.update()


def set_local_sway(pose_bone, axis, degrees, phase):
    """Set a small local-axis rotation for one sample of the idle cycle."""
    angle = math.radians(degrees) * math.sin(phase)
    base = pose_bone.get("_idle_base_rotation")
    if base is None:
        base = pose_bone.rotation_quaternion.copy()
        pose_bone["_idle_base_rotation"] = list(base)
    else:
        base = Quaternion(base)
    pose_bone.rotation_mode = "QUATERNION"
    pose_bone.rotation_quaternion = base @ Quaternion(Vector(axis), angle)
    pose_bone.keyframe_insert(data_path="rotation_quaternion", group=pose_bone.name)


def main():
    armature = find_target_armature()
    bpy.context.scene.render.fps = FPS
    bpy.context.scene.frame_start = START_FRAME
    bpy.context.scene.frame_end = END_FRAME

    # Remove only a previous action with this exact name; other actions are preserved.
    previous = bpy.data.actions.get(ACTION_NAME)
    if previous:
        bpy.data.actions.remove(previous)

    bpy.ops.object.select_all(action="DESELECT")
    armature.select_set(True)
    bpy.context.view_layer.objects.active = armature
    bpy.ops.object.mode_set(mode="POSE")

    for pose_bone in armature.pose.bones:
        pose_bone.location = (0.0, 0.0, 0.0)
        pose_bone.rotation_mode = "QUATERNION"
        pose_bone.rotation_quaternion = (1.0, 0.0, 0.0, 0.0)
        pose_bone.scale = (1.0, 1.0, 1.0)

    bpy.context.view_layer.update()
    pose_upper_arm_down(armature, "J_Bip_L_UpperArm")
    pose_upper_arm_down(armature, "J_Bip_R_UpperArm")

    action = bpy.data.actions.new(ACTION_NAME)
    armature.animation_data_create()
    armature.animation_data.action = action

    # Preserve the relaxed arm pose throughout the loop.
    for frame in (START_FRAME, END_FRAME):
        bpy.context.scene.frame_set(frame)
        for name in ("J_Bip_L_UpperArm", "J_Bip_R_UpperArm"):
            armature.pose.bones[name].keyframe_insert(
                data_path="rotation_quaternion", frame=frame, group=name
            )

    chest = armature.pose.bones["J_Bip_C_Chest"]
    upper_chest = armature.pose.bones["J_Bip_C_UpperChest"]
    head = armature.pose.bones["J_Bip_C_Head"]
    hips = armature.pose.bones["J_Bip_C_Hips"]

    # Five evenly spaced samples; the first and last samples are identical for looping.
    sample_frames = (1, 31, 61, 91, 121)
    for frame in sample_frames:
        phase = 2.0 * math.pi * (frame - START_FRAME) / (END_FRAME - START_FRAME)
        bpy.context.scene.frame_set(frame)

        for bone, axis, amount in (
            (chest, (1.0, 0.0, 0.0), CHEST_BREATH_DEGREES),
            (upper_chest, (1.0, 0.0, 0.0), UPPER_CHEST_BREATH_DEGREES),
            (head, (0.0, 1.0, 0.0), HEAD_SWAY_DEGREES),
            (hips, (0.0, 1.0, 0.0), HIP_SWAY_DEGREES),
        ):
            set_local_sway(bone, axis, amount, phase)

    # Smooth interpolation avoids abrupt velocity changes between samples.
    for fcurve in getattr(action, "fcurves", []):
        for key in fcurve.keyframe_points:
            key.interpolation = "BEZIER"
            key.handle_left_type = "AUTO_CLAMPED"
            key.handle_right_type = "AUTO_CLAMPED"

    bpy.ops.object.mode_set(mode="OBJECT")

    output_dir = os.path.dirname(bpy.data.filepath) if bpy.data.filepath else os.getcwd()
    output_path = os.path.join(output_dir, OUTPUT_FILENAME)

    # Export only the armature: the runtime VRM supplies the visible mesh.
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
    print(f"Exported animation GLB: {output_path}")
    print("Verify the arm pose and local rotation axes in Blender before using it in the app.")


if __name__ == "__main__":
    main()
