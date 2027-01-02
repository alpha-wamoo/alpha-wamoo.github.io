# Jump animation (Blender → GLB)

This folder contains a one-shot jump animation for the VRM armature used by the avatar application.

## Motion

- Duration: 1.36 seconds at 30 fps.
- Clip name: `Jump`.
- Phases: anticipation crouch, take-off, airborne pose, landing compression, and recovery.
- The hips move vertically while the legs, feet, torso, and arms animate.
- The clip is intended for one-shot playback; do not loop it.

## Files

- `jump.glb`: animation-only glTF binary. The application supplies the visible VRM mesh.
- `create_jump_animation.py`: Blender script for recreating the action from the imported VRM armature.

## Recreate in Blender

1. Import `avatar/models/sample_optimized.vrm` with VRM Add-on for Blender.
2. Save the Blender project.
3. Open the Scripting workspace.
4. Load `create_jump_animation.py` and run it.
5. Inspect the jump and landing poses in Pose Mode and play the timeline.
6. The script exports `jump.glb` beside the saved `.blend` file.

The script targets the humanoid bone names used by the repository. It does not modify the source VRM.

## Runtime

The `Animations.JUMP` enum value identifies this asset. `AnimationManager` resolves the GLB path and the `Jump` clip name internally, then binds tracks to matching nodes in the loaded VRM:

```js
await this.animationManager.load(Animations.JUMP);
this.animationManager.play(Animations.JUMP, {
    loop: false,
    fadeDuration: 0.15,
    clampWhenFinished: true
});
```

The exported asset is constructed from the repository's existing idle-animation node hierarchy, so the clip uses the same node names. The exact joint axes and landing contact should still be visually checked in the browser; Blender export settings or VRM import conventions may require axis adjustments.
