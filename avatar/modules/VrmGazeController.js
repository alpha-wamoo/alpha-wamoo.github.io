import * as THREE from "three";

export default class GazeController {
    /**
     * @constructor
     * @param {import("@pixiv/three-vrm").VRM} vrm 
     * @param {Object} [options]
     * @param {number} [options.minInterval=1.5] 最小の注視点変更間隔（秒）
     * @param {number} [options.maxInterval=4.0] 最大の注視点変更間隔（秒）
     * @param {number} [options.horizontalRange=1.5] 水平方向の注視点範囲（ワールド座標系）
     * @param {number} [options.verticalRange=0.8] 垂直方向の注視点範囲（ワールド座標系）
     * @param {number} [options.smoothness=3.0] 注視点の追従速度 
     */
    constructor(vrm, options = {}) {

        this.vrm = vrm;
        this.lookAt = vrm.lookAt;
        this.enabled = true;

        this.minInterval = options.minInterval ?? 1.5;
        this.maxInterval = options.maxInterval ?? 4.0;

        this.horizontalRange = options.horizontalRange ?? 1.5;
        this.verticalRange = options.verticalRange ?? 0.8;

        this.smoothness = options.smoothness ?? 3.0;

        this.timer = 0;
        this.nextChangeTime = this.getNextInterval();

        this.currentX = 0;
        this.currentY = 0;

        this.targetX = 0;
        this.targetY = 0;

        // 視線の目標オブジェクト
        this.target = new THREE.Object3D();

        // VRMの頭付近を基準に配置
        this.target.position.set(0, 1.5, 5);

        // VRMに視線目標を登録
        if (this.lookAt) {
            this.lookAt.target = this.target;
        }
    }

    getNextInterval() {
        return this.minInterval + Math.random() * (this.maxInterval - this.minInterval);
    }

    chooseNewTarget() {
        if (Math.random() < 0.3) {
            this.targetX = 0;
            this.targetY = 0;
        } else {
            this.targetX = (Math.random() * 2 - 1) * this.horizontalRange;
            this.targetY = (Math.random() * 2 - 1) * this.verticalRange;
        }
    }

    update(deltaTime) {
        if (!this.enabled || !this.lookAt) return;

        this.timer += deltaTime;

        if (this.timer >= this.nextChangeTime) {
            this.timer = 0;
            this.nextChangeTime = this.getNextInterval();
            this.chooseNewTarget();
        }

        const factor = 1 - Math.exp(-this.smoothness * deltaTime);
        this.currentX += (this.targetX - this.currentX) * factor;
        this.currentY += (this.targetY - this.currentY) * factor;

        this.target.position.set(
            this.currentX,
            1.5 + this.currentY,
            5
        );
    }

    setEnabled(enabled) {
        this.enabled = enabled;
        if (!enabled) {
            this.targetX = 0;
            this.targetY = 0;
        }
    }
}