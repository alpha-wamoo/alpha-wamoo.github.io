import { AnimationMixer, LoopOnce, LoopRepeat } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { AnimationError } from "../Errors/index.js";

/**
 * 外部GLBで定義されたアニメーションをVRMモデル上で管理するクラス
 *
 * モーション側とVRM側で、ボーン名・階層・Transform構造が対応していることを前提とする。
 */
export default class AnimationManager {

    /**
     * @param {import("@pixiv/three-vrm").VRM} vrm
     */
    constructor(vrm) {
        if (!vrm?.scene) {
            throw new AnimationError(
                "A valid VRM instance is required to initialize AnimationManager"
            );
        }

        this.vrm = vrm;
        this.loader = new GLTFLoader();
        this.mixer = new AnimationMixer(vrm.scene);

        /** @type {Map<string, import("three").AnimationClip>} */
        this.clips = new Map();

        /** @type {import("three").AnimationAction | null} */
        this.currentAction = null;

        /** @type {Set<import("three").AnimationAction>} */
        this.fadingActions = new Set();

        this.disposed = false;
    }

    /**
     * GLBファイルからアニメーションクリップを読み込む
     * @param {string} path
     * @returns {Promise<string[]>} 読み込んだクリップ名
     */
    async load(path) {
        this.assertActive();

        try {
            const gltf = await this.loader.loadAsync(path);
            const animations = gltf.animations ?? [];

            if (animations.length === 0) {
                throw new AnimationError(
                    `No animation clips found in: ${path}`,
                    { code: "ANIMATION_NOT_FOUND", path }
                );
            }

            const namedClips = animations.map((clip, index) => ({
                clip,
                name: clip.name?.trim() || `Animation_${this.clips.size + index + 1}`
            }));
            const namesInFile = new Set();

            for (const { name } of namedClips) {
                if (this.clips.has(name) || namesInFile.has(name)) {
                    throw new AnimationError(
                        `An animation named "${name}" is already loaded`,
                        { code: "ANIMATION_DUPLICATE", path }
                    );
                }

                namesInFile.add(name);
            }

            for (const { clip, name } of namedClips) {
                this.bindClipTracks(clip, path);
                clip.name = name;
                this.clips.set(name, clip);
            }

            return namedClips.map(({ name }) => name);
        } catch (error) {
            if (error instanceof AnimationError) {
                throw error;
            }

            throw new AnimationError(
                `Failed to load animation: ${path}`,
                { code: "ANIMATION_LOAD_FAILED", cause: error, path }
            );
        }
    }

    /**
     * GLBのボーン名ベースのトラックをVRM内の実ノードUUIDへ結び付ける
     *
     * Three.jsのAnimationMixerが名前の重複や名前解決に左右されず、
     * 読み込み対象のVRM内にあるノードを直接参照できるようにする。
     *
     * @param {import("three").AnimationClip} clip
     * @param {string} path 読み込んだGLBのパス
     */
    bindClipTracks(clip, path) {
        for (const track of clip.tracks) {
            const separatorIndex = track.name.lastIndexOf(".");

            if (separatorIndex <= 0) {
                throw new AnimationError(
                    `Invalid animation track target: ${track.name}`,
                    { code: "ANIMATION_TRACK_INVALID", path }
                );
            }

            const nodeName = track.name.slice(0, separatorIndex);
            const propertyPath = track.name.slice(separatorIndex);
            let targetNode = null;
            let matchCount = 0;

            this.vrm.scene.traverse((node) => {
                if (node.name !== nodeName) return;

                targetNode = node;
                matchCount++;
            });

            if (matchCount !== 1) {
                throw new AnimationError(
                    matchCount === 0
                        ? `Animation target node not found: ${nodeName}`
                        : `Animation target node name is ambiguous: ${nodeName}`,
                    {
                        code: matchCount === 0
                            ? "ANIMATION_TARGET_NOT_FOUND"
                            : "ANIMATION_TARGET_AMBIGUOUS",
                        path
                    }
                );
            }

            track.name = `${targetNode.uuid}${propertyPath}`;
        }
    }

    /**
     * 読み込み済みアニメーションを再生する
     * @param {string} name
     * @param {{
     *   loop?: boolean,
     *   fadeDuration?: number,
     *   timeScale?: number,
     *   clampWhenFinished?: boolean
     * }} [options]
     * @returns {import("three").AnimationAction}
     */
    play(name, {
        loop = true,
        fadeDuration = 0.25,
        timeScale = 1,
        clampWhenFinished = false
    } = {}) {
        this.assertActive();

        const clip = this.clips.get(name);

        if (!clip) {
            throw new AnimationError(
                `Animation not found: ${name}`,
                { code: "ANIMATION_NOT_FOUND" }
            );
        }

        try {
            const previousAction = this.currentAction;
            const action = this.mixer.clipAction(clip);
            this.fadingActions.delete(action);

            if (previousAction && previousAction !== action) {
                this.fadeOutAction(previousAction, fadeDuration);
            }

            action.reset();
            action.enabled = true;
            action.paused = false;
            action.timeScale = timeScale;
            action.clampWhenFinished = clampWhenFinished;
            action.setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1);

            if (fadeDuration > 0) {
                action.fadeIn(fadeDuration);
            }

            action.play();
            this.currentAction = action;

            return action;
        } catch (error) {
            throw new AnimationError(
                `Failed to play animation: ${name}`,
                { code: "ANIMATION_PLAY_FAILED", cause: error }
            );
        }
    }

    /**
     * 現在のアニメーションを停止する
     * @param {number} fadeDuration フェードアウト時間（秒）
     */
    stop(fadeDuration = 0) {
        this.assertActive();

        if (!this.currentAction) return;

        this.fadeOutAction(this.currentAction, fadeDuration);
        this.currentAction = null;
    }

    /**
     * アニメーション時間を更新する
     * @param {number} deltaTime 前フレームからの経過秒数
     */
    update(deltaTime) {
        if (this.disposed) return;

        try {
            this.mixer.update(deltaTime);

            for (const action of this.fadingActions) {
                if (action.getEffectiveWeight() <= 0.001) {
                    action.stop();
                    this.fadingActions.delete(action);
                }
            }
        } catch (error) {
            throw new AnimationError(
                "Failed to update animations",
                { code: "ANIMATION_UPDATE_FAILED", cause: error }
            );
        }
    }

    /**
     * 読み込み済みアニメーション名を取得する
     * @returns {string[]}
     */
    getAvailableAnimations() {
        return [...this.clips.keys()];
    }

    /**
     * リソースを解放する
     */
    dispose() {
        if (this.disposed) return;

        this.mixer.stopAllAction();
        this.mixer.uncacheRoot(this.vrm.scene);
        this.clips.clear();
        this.fadingActions.clear();
        this.currentAction = null;
        this.disposed = true;
    }

    /**
     * フェードアウト対象のActionを設定する
     * @param {import("three").AnimationAction} action
     * @param {number} duration
     */
    fadeOutAction(action, duration) {
        if (duration > 0) {
            action.fadeOut(duration);
            this.fadingActions.add(action);
        } else {
            action.stop();
            this.fadingActions.delete(action);
        }
    }

    /**
     * 解放済みインスタンスの使用を防ぐ
     */
    assertActive() {
        if (this.disposed) {
            throw new AnimationError(
                "AnimationManager has already been disposed",
                { code: "ANIMATION_MANAGER_DISPOSED" }
            );
        }
    }
}
