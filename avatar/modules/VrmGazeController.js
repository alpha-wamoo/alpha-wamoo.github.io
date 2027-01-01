import {VRM} from "three";

export class GazeController {
    /**
     * @constructor
     * @param {VRM} vrm 
     * @param {Object} [options]
     * @param {number} [options.minInterval=1.5] - 視線移動の最小間隔（秒）
     * @param {number} [options.maxInterval=4.0] - 視線移動の最大間隔（秒）
     * @param {number} [options.horizontalRange=15] - 水平方向の視線移動範囲（度）
     * @param {number} [options.verticalRange=8] - 垂直方向の視線移動範囲（度）
     * @param {number} [options.smoothness=3.0] - 視線移動の滑らかさ
     */
    constructor(vrm, options = {}) {

        this.vrm = vrm;
        this.lookAt = vrm.lookAt;
        this.enabled = true;

        this.minInterval = options.minInterval ?? 1.5;
        this.maxInterval = options.maxInterval ?? 4.0;

        // 視線の移動範囲（度）
        this.horizontalRange = options.horizontalRange ?? 15;
        this.verticalRange = options.verticalRange ?? 8;

        // 視線移動の滑らかさ
        this.smoothness = options.smoothness ?? 3.0;

        this.timer = 0;
        this.nextChangeTime = this.getNextInterval();

        this.currentYaw = 0;
        this.currentPitch = 0;

        this.targetYaw = 0;
        this.targetPitch = 0;
    }

    getNextInterval() {
        return this.minInterval +
            Math.random() * (this.maxInterval - this.minInterval);
    }

    chooseNewTarget() {

        // ときどき正面を見る
        if (Math.random() < 0.3) {
            this.targetYaw = 0;
            this.targetPitch = 0;
        } else {
            this.targetYaw =
                (Math.random() * 2 - 1) * this.horizontalRange;

            this.targetPitch =
                (Math.random() * 2 - 1) * this.verticalRange;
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

        this.currentYaw +=
            (this.targetYaw - this.currentYaw) * factor;

        this.currentPitch +=
            (this.targetPitch - this.currentPitch) * factor;

        // VRMの視線目標を設定
        this.lookAt.yaw = this.currentYaw;
        this.lookAt.pitch = this.currentPitch;
    }

    setEnabled(enabled) {
        this.enabled = enabled;

        if (!enabled) {
            this.targetYaw = 0;
            this.targetPitch = 0;
        }
    }
}