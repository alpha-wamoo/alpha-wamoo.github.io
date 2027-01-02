import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CameraError } from "./Errors/index.js";

/**
 * カメラとOrbitControlsの管理を担当するクラス
 */
export default class CameraController {

    constructor(container, rendererElement) {
        try {
            this.camera = new THREE.PerspectiveCamera(
                35,
                container.clientWidth / container.clientHeight,
                0.1,
                100
            );

            // OrbitControls
            this.controls = new OrbitControls(
                this.camera,
                rendererElement
            );

            // 画面の向きに合わせた初期構図を設定
            this.#setInitialView();

            // 滑らかな操作
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.08;

            // 回転速度
            this.controls.rotateSpeed = 0.7;

            // ズーム制限
            this.controls.minDistance = 1.5;
            this.controls.maxDistance = 8;

            // 上下方向の回転制限
            this.controls.minPolarAngle = 0.2;
            this.controls.maxPolarAngle = Math.PI * 0.85;

            this.controls.update();
        } catch (error) {
            throw new CameraError("Failed to initialize camera controls", error);
        }
    }

    /**
     * 画面の向きに応じた初期カメラ位置と注視点を設定する
     * 横画面では肩から上、縦画面では上半身が収まる距離に調整する
     * @private
     */
    #setInitialView() {
        const isLandscape = this.camera.aspect > 1;
        const distance = isLandscape ? 1.8 : 3.2;
        const targetY = isLandscape ? 1.45 : 1.2;

        this.camera.position.set(0, targetY + distance * 0.1, distance);
        this.controls.target.set(0, targetY, 0);
        this.controls.update();
    }

    /**
     * カメラのアスペクト比を更新
     */
    resize(width, height) {
        try {
            const wasLandscape = this.camera.aspect > 1;

            this.camera.aspect = width / height;
            this.camera.updateProjectionMatrix();

            // 縦横が切り替わった場合は、その画面向けの初期構図にする
            if (wasLandscape !== (this.camera.aspect > 1)) {
                this.#setInitialView();
            }
        } catch (error) {
            throw new CameraError("Failed to resize camera", error);
        }
    }

    /**
     * カメラを初期位置に戻す
     */
    reset() {
        try {
            this.#setInitialView();
        } catch (error) {
            throw new CameraError("Failed to reset camera", error);
        }
    }

    /**
     * カメラを取得
     */
    get instance() {
        return this.camera;
    }

    /**
     * OrbitControlsを取得
     */
    get orbitControls() {
        return this.controls;
    }

    /**
     * 操作状態を更新
     */
    update() {
        try {
            this.controls.update();
        } catch (error) {
            throw new CameraError("Failed to update camera controls", error);
        }
    }

    /**
     * リソースを解放
     */
    dispose() {
        try {
            this.controls.dispose();
        } catch (error) {
            throw new CameraError("Failed to dispose camera controls", error);
        }
    }
}
