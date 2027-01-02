
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/**
 * カメラとOrbitControlsの管理を担当するクラス
 */
export default class CameraController {

    constructor(container, rendererElement) {
        this.camera = new THREE.PerspectiveCamera(
            35,
            container.clientWidth / container.clientHeight,
            0.1,
            100
        );

        // 初期位置
        this.camera.position.set(0, 1.5, 5);
        this.camera.lookAt(0, 1, 0);

        // OrbitControls
        this.controls = new OrbitControls(
            this.camera,
            rendererElement
        );

        this.controls.target.set(0, 1, 0);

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
    }

    /**
     * カメラのアスペクト比を更新
     */
    resize(width, height) {
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
    }

    /**
     * カメラを初期位置に戻す
     */
    reset() {
        this.camera.position.set(0, 1.5, 5);
        this.controls.target.set(0, 1, 0);
        this.controls.update();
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
        this.controls.update();
    }

    /**
     * リソースを解放
     */
    dispose() {
        this.controls.dispose();
    }
};