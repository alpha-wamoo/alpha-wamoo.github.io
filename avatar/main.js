import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import * as Vrm from "./modules/Vrm/index.js";
import Renderer from "./modules/Renderer.js";
import CameraController from "./modules/CameraController.js";

// 基本設定
const MODEL_PATH = "./models/sample_optimized.vrm";
/**@type {Vrm.ExpressionManager} */
let vrmExpressionManager = null;
/**@type {Vrm.BlinkController} */
let vrmBlinkController = null;
/**@type {Vrm.GazeController} */
let vrmGazeController = null;
const container = document.getElementById("canvas-container");
const status = document.getElementById("status");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10131c);


// Renderer
const renderer = new Renderer(container, status);


// Camera
const cameraController = new CameraController(
    container,
    renderer.domElement
);
const camera = cameraController.instance;


// ライティング
const ambientLight = new THREE.HemisphereLight(
    0xffffff,
    0x303050,
    2
);

scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(
    0xffffff,
    2
);

directionalLight.position.set(2, 4, 3);

scene.add(directionalLight);


// VRMモデル読み込み
let currVrm = null;
const vrmLoader = new Vrm.Loader();
vrmLoader.load(
    MODEL_PATH,
    progress => {
        if (progress.total > 0) {
            const percent = progress.loaded / progress.total * 100;
            status.textContent = `Loading: ${percent.toFixed(0)}%`;
        } else {
            status.textContent = "Loading model...";
        }
    }
).then(vrm => {
    // シーンに追加
    currVrm = vrm;
    scene.add(vrm.scene);

    // 表情コントローラー
    vrmExpressionManager = new Vrm.ExpressionManager(vrm, {
        neutral: "neutral",
        happy: "happy",
        angry: "angry",
        relaxed: "relaxed",
        sad: "sad",
        surprised: "Surprised"
    });

    // まばたきコントローラー
    vrmBlinkController = new Vrm.BlinkController(vrm, {
        minInterval: 2,
        maxInterval: 5,
        duration: 0.2
    });

    // 視線コントローラー
    vrmGazeController = new Vrm.GazeController(vrm, {
        minInterval: 1.5,
        maxInterval: 4.0,
        horizontalRange: 3,
        verticalRange: 1,
        smoothness: 3.0
    });

    status.textContent = "Model Loaded";
    console.log("VRM loaded:", vrm);

    // 表情一覧を取得
    const expressions = vrm.expressionManager.expressions;
    console.log("Available expressions:");

    for (const expression of expressions) {
        console.log(expression.expressionName);
    }

    // 表情ボタンを生成
    for (const exprKey of vrmExpressionManager.getAvailableExpressionKeys()) {
        const button = document.createElement("button");
        const exprName = vrmExpressionManager.getExpressionName(exprKey);

        button.textContent = exprName;
        button.id = `expression-${exprKey}`;
        button.onclick = () => vrmExpressionManager.setExpression(exprKey);

        document.getElementById("controls").appendChild(button);
    }
}).catch(error => {
    console.error("VRM loading failed:", error);
    status.textContent = "Model Load Error";
});


// アニメーション
const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const deltaTime = clock.getDelta();
    if (currVrm) {
        currVrm.update(deltaTime);

        if (vrmBlinkController) {
            vrmBlinkController.update(deltaTime);
        }
        if (vrmGazeController) {
            vrmGazeController.update(deltaTime);
        }
    }

    cameraController.update(deltaTime);
    renderer.render(scene, camera);
}

animate();


// 画面サイズ変更
function resize() {

    const width = container.clientWidth;
    const height = container.clientHeight;

    cameraController.resize(width, height);
    renderer.resize(width, height);
}

window.addEventListener("resize", resize);


// ボタン押下
document.getElementById("reset-camera").onclick = () => {
    cameraController.reset();
};