# Idle animation (Blender → GLB)

This folder contains a Blender Python script for creating a first idle animation
for the VRM model in `avatar/models/sample_optimized.vrm`.

## Target model structure

The script targets these humanoid bones found in the repository's optimized VRM:

- `J_Bip_C_Hips`, `J_Bip_C_Spine`, `J_Bip_C_Chest`, `J_Bip_C_UpperChest`
- `J_Bip_C_Neck`, `J_Bip_C_Head`
- `J_Bip_L_UpperArm`, `J_Bip_R_UpperArm`

It expects the VRM to have been imported as an armature using VRM Add-on for Blender.
It deliberately does not rename or modify the source VRM file.

## Create the animation

1. Open Blender and import `avatar/models/sample_optimized.vrm` with VRM Add-on for Blender.
2. Save the Blender project (`.blend`) in a working directory.
3. Switch to the Scripting workspace.
4. Open `create_idle_animation.py` in the Text Editor and click **Run Script**.
5. Inspect the result in Pose Mode and play the timeline. The script creates an action
   named `Idle` with a four-second cycle at 30 fps.
6. The script exports `idle.glb` beside the saved `.blend` file.

The first pose lowers both upper arms from the imported T-pose. The loop then adds
subtle chest/upper-chest breathing, slight head sway, and slight hip sway. Motion
amplitudes are intentionally small and can be adjusted near the top of the script.

## Export and runtime compatibility

The exported file is an animation-only GLB containing the armature and its animation;
the runtime VRM supplies the visible mesh. Keep the humanoid node names and hierarchy
unchanged. The animation tracks must resolve to the corresponding nodes under the
VRM scene used by `AnimationManager`.

After exporting, place the generated file at:

`avatar/animations/idle/idle.glb`

The application selects this asset through the `Animations.IDLE` enum value. The manager resolves the GLB path and the `Idle` clip name internally:

```js
await this.animationManager.load(Animations.IDLE);
this.animationManager.play(Animations.IDLE, {
    loop: true,
    fadeDuration: 0.5
});
```

The GLB has not been generated or tested in Blender in this repository. In particular,
check the arm-down pose and local rotation axes visually after running the script.
If the arms rotate in an unexpected direction, adjust the target direction in
`pose_upper_arm_down()` before exporting. Also verify that the exported animation
clip name is `Idle` and that its tracks bind to the VRM armature in the browser.
