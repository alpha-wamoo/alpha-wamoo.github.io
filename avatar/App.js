
import * as THREE from "three";
import { Vrm, Renderer, CameraController, ErrorManager } from "./modules/index.js";

const MODEL_PATH = "./models/sample_optimized.vrm";

export default class App {
    constructor() {
        this.container = document.getElementById("canvas-container");
        this.status = document.getElementById("status");
        this.controls = document.getElementById("controls");
        this.errorContainer = document.getElementById("error-container");
        this.errorTitle = document.getElementById("error-title");
        this.errorDetails = document.getElementById("error-details");

        if (!this.container) throw new Error("canvas-container not found");

        // Three.js関連
        this.scene = null;
        this.renderer = null;
        this.cameraController = null;

        // VRM関連
        this.currVrm = null;
        this.vrmExpressionManager = null;
        this.vrmBlinkController = null;
        this.vrmGazeController = null;

        // アニメーション関連
        this.clock = new THREE.Clock();
        this.animationFrameId = null;
        this.isRunning = false;

        // イベントハンドラを保持
        this.resizeHandler = this.resize.bind(this);
        this.resetCameraHandler = this.resetCamera.bind(this);
        this.animateHandler = this.animate.bind(this);
    }

    // アプリケーション初期化
    async init(vrmPath = MODEL_PATH) {
        this.initScene();
        this.initRenderer();
        this.initCamera();
        this.initLights();
        this.initEvents();

        this.start();

        await this.loadVrm(vrmPath);
    }

    // シーン初期化
    initScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x10131c);
    }

    // Renderer初期化
    initRenderer() {
        this.renderer = new Renderer(
            this.container,
            this.status
        );
    }

    // Camera初期化
    initCamera() {
        this.cameraController = new CameraController(
            this.container,
            this.renderer.domElement
        );
    }

    // ライティング初期化
    initLights() {
        const ambientLight = new THREE.HemisphereLight(
            0xffffff,
            0x303050,
            2
        );

        this.scene.add(ambientLight);

        const directionalLight = new THREE.DirectionalLight(
            0xffffff,
            2
        );

        directionalLight.position.set(2, 4, 3);

        this.scene.add(directionalLight);
    }

    // イベント登録
    initEvents() {
        window.addEventListener("resize", this.resizeHandler);

        document.getElementById("reset-camera")
        ?.addEventListener("click", this.resetCameraHandler);
    }

    // VRM読み込み
    async loadVrm(path = MODEL_PATH) {
        const vrmLoader = new Vrm.Loader();

        try {
            const vrm = await vrmLoader.load(path, (progress) => {
                if (progress.total > 0) {
                    const percent =
                        progress.loaded / progress.total * 100;

                    this.status.textContent =
                        `Loading: ${percent.toFixed(0)}%`;
                } else {
                    this.status.textContent = "Loading model...";
                }
            });

            this.currVrm = vrm;
            this.scene.add(vrm.scene);

            this.initVrmControllers(vrm);
            this.createExpressionButtons();

            this.status.textContent = "Model Loaded";

            console.log("VRM loaded:", vrm);

        } catch (error) {
            console.error("VRM loading failed:", error);
            this.status.textContent = "Model Load Error";
            this.errorManager.show(error);
        }
    }

    // VRMコントローラー初期化
    initVrmControllers(vrm) {
        this.vrmExpressionManager = new Vrm.ExpressionManager(vrm, {
            neutral: "neutral",
            happy: "happy",
            angry: "angry",
            relaxed: "relaxed",
            sad: "sad",
            surprised: "Surprised"
        });

        this.vrmBlinkController = new Vrm.BlinkController(vrm, {
            minInterval: 2,
            maxInterval: 5,
            duration: 0.2
        });

        this.vrmGazeController = new Vrm.GazeController(vrm, {
            minInterval: 1.5,
            maxInterval: 4.0,
            horizontalRange: 3,
            verticalRange: 1,
            smoothness: 3.0
        });
    }

    // 表情ボタン生成
    createExpressionButtons() {
        if (!this.controls) return;

        for (const exprKey of
            this.vrmExpressionManager.getAvailableExpressionKeys()) {

            const button = document.createElement("button");
            const exprName =
                this.vrmExpressionManager.getExpressionName(exprKey);

            button.textContent = exprName;
            button.id = `expression-${exprKey}`;

            button.addEventListener("click", () => {
                this.vrmExpressionManager.setExpression(exprKey);
            });

            this.controls.appendChild(button);
        }
    }

    // アニメーション開始
    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.clock.start();
        this.animate();
    }

    // アニメーション停止
    stop() {
        this.isRunning = false;

        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    // アニメーション更新
    animate() {
        if (!this.isRunning) return;

        this.animationFrameId =
            requestAnimationFrame(this.animateHandler);

        const deltaTime = this.clock.getDelta();

        if (this.currVrm) {
            this.currVrm.update(deltaTime);

            this.vrmBlinkController?.update(deltaTime);
            this.vrmGazeController?.update(deltaTime);
        }

        this.cameraController.update();
        this.renderer.render(
            this.scene,
            this.cameraController.instance
        );
    }

    // 画面サイズ変更
    resize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        this.cameraController.resize(width, height);
        this.renderer.resize(width, height);
    }

    // カメラリセット
    resetCamera() {
        this.cameraController.reset();
    }

    // アプリケーション終了処理
    dispose() {
        this.stop();

        window.removeEventListener("resize", this.resizeHandler);

        document
            .getElementById("reset-camera")
            ?.removeEventListener("click", this.resetCameraHandler);

        this.cameraController?.dispose();
        this.renderer?.dispose();
    }

    /**
     * エラー表示
     * @param {string} title 
     * @param {Error} error 
     */
    showError(title, error) {
        const container = document.getElementById("error-container");
        const titleElement = document.getElementById("error-title");
        const detailsElement = document.getElementById("error-details");

        // エラー情報を文字列化
        let details = "";

        if (error instanceof Error) {
            details = `${error.name}: ${error.message}`;

            if (error.stack) {
                details += `\n\n${error.stack}`;
            }

            if (error.cause) {
                details += `\n\nCaused by:\n${error.cause}`;
            }
        } else {
            details = String(error);
        }

        titleElement.textContent = title;
        detailsElement.textContent = details;

        container.hidden = false;
        console.error(title, error);
    }
}
