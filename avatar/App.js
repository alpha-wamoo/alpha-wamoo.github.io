import * as THREE from "three";
import {
    Vrm,
    Animation,
    Renderer,
    CameraController,
    ErrorManager
} from "./modules/index.js";
import { ElementNotFoundError } from "./modules/Errors/index.js";

const MODEL_PATH_DEFAULT = "./models/sample_optimized.vrm";

export default class App {
    constructor() {
        this.container = document.getElementById("canvas-container");
        this.status = document.getElementById("status");
        this.controls = document.getElementById("controls");
        this.errorManager = new ErrorManager(
            document.getElementById("error-container"),
            document.getElementById("error-title"),
            document.getElementById("error-details")
        );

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
        this.animationManager = null;
        this.clock = new THREE.Clock();
        this.animationFrameId = null;
        this.isRunning = false;

        // イベントハンドラを保持
        this.resizeHandler = this.resize.bind(this);
        this.resetCameraHandler = this.resetCamera.bind(this);
        this.animateHandler = this.animate.bind(this);
    }

    // アプリケーション初期化
    async init(vrmPath = MODEL_PATH_DEFAULT) {
        try {
            if (!this.container) {
                throw new ElementNotFoundError("canvas-container");
            }

            this.initScene();
            this.initRenderer();
            this.initCamera();
            this.initLights();
            this.initEvents();

            this.start();

            await this.loadVrm(vrmPath);
        } catch (error) {
            this.status && (this.status.textContent = "Initialization Error");
            this.errorManager.show(error, "Application Initialization Failed");
        }
    }

    /** シーン初期化 */
    initScene() {
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color(0x10131c);
    }

    /** Renderer初期化 */
    initRenderer() {
        this.renderer = new Renderer(
            this.container,
            this.status,
            error => this.errorManager.show(error, "Renderer Error")
        );
    }

    /** Camera初期化 */
    initCamera() {
        this.cameraController = new CameraController(
            this.container,
            this.renderer.domElement
        );
    }

    /** ライティング初期化 */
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

    /** イベント登録 */
    initEvents() {
        window.addEventListener("resize", this.resizeHandler);

        document.getElementById("reset-camera")
        ?.addEventListener("click", this.resetCameraHandler);
    }

<<<<<<< HEAD
    /** VRM読み込み */
    async loadVrm(path = MODEL_PATH_DEFAULT) {
        const vrmLoader = new Vrm.Loader();

=======
    // VRM読み込み処理全体の進行を管理
    async loadVrm(path = MODEL_PATH) {
>>>>>>> 87b5ddfadb4ca8c0206ef23c689039f4b8643611
        try {
            const vrm = await this.loadVrmModel(path);

            this.configureVrm(vrm);
            this.initVrmControllers(vrm);
            this.createExpressionButtons();

<<<<<<< HEAD
            // デフォルトの待機モーションを読み込み、ループ再生する
            try {
                await this.animationManager.load("./animations/idle/idle.glb");
                this.currVrm.humanoid.autoUpdateHumanBones = false;
                this.animationManager.play("Idle", {
                    loop: true,
                    fadeDuration: 0.5
                });
            } catch (error) {
                this.errorManager.show(error, "Default Animation Loading Failed");
            }
=======
            await this.loadDefaultAnimation();
>>>>>>> 87b5ddfadb4ca8c0206ef23c689039f4b8643611

            if (this.status) this.status.textContent = "Model Loaded";

            console.log("VRM loaded:", vrm);
        } catch (error) {
            if (this.status) this.status.textContent = "Model Load Error";
            this.errorManager.show(error, "VRM Loading Failed");
        }
    }

<<<<<<< HEAD
    /** VRMコントローラー初期化 */
=======
    /**
     * VRMモデルを読み込み、アプリケーションのシーンに登録する
     * @param {string} path VRMファイルのパス
     * @returns {Promise<import("@pixiv/three-vrm").VRM>}
     */
    async loadVrmModel(path) {
        const vrmLoader = new Vrm.Loader();

        const vrm = await vrmLoader.load(path, (progress) => {
            if (progress.total > 0) {
                const percent =
                    progress.loaded / progress.total * 100;

                if (this.status) {
                    this.status.textContent =
                        `Loading: ${percent.toFixed(0)}%`;
                }
            } else if (this.status) {
                this.status.textContent = "Loading model...";
            }
        });

        this.currVrm = vrm;
        this.scene.add(vrm.scene);

        return vrm;
    }

    /**
     * VRMモデル全体のボーン更新方針を設定する
     * @param {import("@pixiv/three-vrm").VRM} vrm
     */
    configureVrm(vrm) {
        vrm.humanoid.autoUpdateHumanBones = false;
    }

    /**
     * デフォルトの待機モーションを読み込み、ループ再生する
     */
    async loadDefaultAnimation() {
        try {
            await this.animationManager.load("./animations/idle/idle.glb");

            this.animationManager.play("Idle", {
                loop: true,
                fadeDuration: 0.5
            });
        } catch (error) {
            this.errorManager.show(error, "Default Animation Loading Failed");
        }
    }

    // VRMコントローラー初期化
>>>>>>> 87b5ddfadb4ca8c0206ef23c689039f4b8643611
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

        this.animationManager = new Animation.AnimationManager(vrm);
    }

    /** 表情ボタン生成 */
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

    /** アニメーション開始 */
    start() {
        if (this.isRunning) return;

        this.isRunning = true;
        this.clock.start();
        this.animate();
    }

    /** アニメーション停止 */
    stop() {
        this.isRunning = false;

        if (this.animationFrameId !== null) {
            cancelAnimationFrame(this.animationFrameId);
            this.animationFrameId = null;
        }
    }

    /** アニメーション更新 */
    animate() {
        if (!this.isRunning) return;

        this.animationFrameId =
            requestAnimationFrame(this.animateHandler);

        const deltaTime = this.clock.getDelta();

        try {
            if (this.currVrm) {
                this.currVrm.update(deltaTime);
                this.animationManager?.update(deltaTime);

                this.vrmBlinkController?.update(deltaTime);
                this.vrmGazeController?.update(deltaTime);
            }

            this.cameraController.update();
            this.renderer.render(
                this.scene,
                this.cameraController.instance
            );
        } catch (error) {
            this.stop();
            this.errorManager.show(error, "Runtime Error");
        }
    }

    /** 画面サイズ変更 */
    resize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;

        try {
            this.cameraController.resize(width, height);
            this.renderer.resize(width, height);
        } catch (error) {
            this.errorManager.show(error, "Resize Error");
        }
    }

    /** カメラリセット */
    resetCamera() {
        try {
            this.cameraController.reset();
        } catch (error) {
            this.errorManager.show(error, "Camera Reset Error");
        }
    }

    /** アプリケーション終了処理 */
    dispose() {
        this.stop();

        window.removeEventListener("resize", this.resizeHandler);

        document
            .getElementById("reset-camera")
            ?.removeEventListener("click", this.resetCameraHandler);

        this.animationManager?.dispose();
        this.cameraController?.dispose();
        this.renderer?.dispose();
    }
}
