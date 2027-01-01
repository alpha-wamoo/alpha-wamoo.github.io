export default class VrmBlinkController {
    /**
     * @param {THREE.VRM} vrm
     * @param {Object} [options]
     * @param {number} [options.minInterval=2] - まばたきの最小間隔（秒）
     * @param {number} [options.maxInterval=5] - まばたきの最大間隔（秒）
     * @param {number} [options.duration=0.15] - まばたきの持続時間（秒）
     * @param {string} [options.expressionName="blink"] - まばたきに使用する表情名
     */
    constructor(vrm, options = {}) {

        this.vrm = vrm;
        this.manager = vrm.expressionManager;

        // まばたき設定
        this.minInterval = options.minInterval ?? 2;
        this.maxInterval = options.maxInterval ?? 5;
        this.duration = options.duration ?? 0.15;
        this.expressionName = options.expressionName ?? "blink";

        // 内部状態
        this.timer = 0;
        this.blinkTimer = 0;
        this.isBlinking = false;

        this.nextBlinkTime = this.getNextInterval();

        // 初期化
        this.manager.setValue(this.expressionName, 0);
    }

    /**
     * 次のまばたきまでの時間を取得
     */
    getNextInterval() {
        return this.minInterval +
            Math.random() * (this.maxInterval - this.minInterval);
    }

    /**
     * 毎フレーム呼び出す更新処理
     * @param {number} deltaTime
     */
    update(deltaTime) {
        if(!this.enabled) return;

        this.timer += deltaTime;

        // まばたき開始
        if (!this.isBlinking && this.timer >= this.nextBlinkTime) {

            this.isBlinking = true;
            this.blinkTimer = 0;
        }

        if (!this.isBlinking) return;

        this.blinkTimer += deltaTime;

        // 0 → 1 → 0 の滑らかな開閉
        const progress = Math.min(
            this.blinkTimer / this.duration,
            1
        );

        const blinkValue = Math.sin(Math.PI * progress);

        this.manager.setValue(
            this.expressionName,
            blinkValue
        );

        // まばたき終了
        if (progress >= 1) {

            this.isBlinking = false;
            this.timer = 0;

            this.nextBlinkTime = this.getNextInterval();

            this.manager.setValue(
                this.expressionName,
                0
            );
        }
    }

    /**
     * まばたきの有効・無効
     */
    setEnabled(enabled) {
        this.enabled = enabled;

        if (!enabled) {
            this.isBlinking = false;
            this.blinkTimer = 0;
            this.manager.setValue(this.expressionName, 0);
        }
    }
};