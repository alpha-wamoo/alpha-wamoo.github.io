import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import {
    VRMLoaderPlugin,
    VRMUtils
} from "@pixiv/three-vrm";
import VrmExpressionManager from "./modules/VrmExpressionManager.js";
import VrmBlinkController from "./modules/VrmBlinkController.js";
import VrmGazeController from "./modules/VrmGazeController.js";


// 基本設定
const MODEL_PATH = "./models/sample_optimized.vrm";
/**@type {VrmExpressionManager} */
let vrmExpressionManager = null;
/**@type {VrmBlinkController} */
let vrmBlinkController = null;
/**@type {VrmGazeController} */
let vrmGazeController = null;
const container = document.getElementById("canvas-container");
const status = document.getElementById("status");
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x10131c);


// カメラ
const camera = new THREE.PerspectiveCamera(
    35,
    container.clientWidth / container.clientHeight,
    0.1,
    100
);

camera.position.set(0, 1.5, 5);
camera.lookAt(0, 1, 0);


// Renderer
const renderer = new THREE.WebGLRenderer({
    antialias: true
});

renderer.domElement.addEventListener(
    "webglcontextlost",
    (event) => {
        event.preventDefault();
        console.error("WebGL context lost");
        status.textContent = "WebGL Context Lost";
    }
);

renderer.domElement.addEventListener(
    "webglcontextrestored",
    () => {
        console.log("WebGL context restored");
    }
);

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(container.clientWidth, container.clientHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

container.appendChild(renderer.domElement);


// カメラ操作
const controls = new OrbitControls(camera, renderer.domElement);

// 注視点
controls.target.set(0, 1, 0);

// 滑らかな操作
controls.enableDamping = true;
controls.dampingFactor = 0.08;

// 回転速度
controls.rotateSpeed = 0.7;

// ズーム制限
controls.minDistance = 1.5;
controls.maxDistance = 8;

// 上下方向の回転制限
controls.minPolarAngle = 0.2;
controls.maxPolarAngle = Math.PI * 0.85;

controls.update();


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
const loader = new GLTFLoader();
loader.register(parser => new VRMLoaderPlugin(parser));
loader.load(
    MODEL_PATH, (gltf) => {
        // VRMオブジェクトを取得
        const vrm = gltf.userData.vrm;

        // VRM 0.x形式の向きを調整
        VRMUtils.rotateVRM0(vrm);

        // シーンに追加
        currVrm = vrm;
        scene.add(vrm.scene);
        vrmExpressionManager = new VrmExpressionManager(vrm, {
            neutral: "neutral",
            happy: "happy",
            angry: "angry",
            relaxed: "relaxed",
            sad: "sad",
            surprised: "Surprised"
        });
        vrmBlinkController = new VrmBlinkController(vrm, {
            minInterval: 2,
            maxInterval: 5,
            duration: 0.2
        });
        vrmGazeController = new VrmGazeController(vrm, {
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
        for(const exprKey of vrmExpressionManager.getAvailableExpressionKeys()){
            const button = document.createElement("button");
            const exprName = vrmExpressionManager.getExpressionName(exprKey);
            button.textContent = exprName;
            button.id = `expression-${exprKey}`;
            button.onclick = () => vrmExpressionManager.setExpression(exprKey);

            document.getElementById("controls").appendChild(button);
        };
    }, (progress) => {

        if (progress.total > 0) {
            const percent = progress.loaded / progress.total * 100;
            status.textContent = `Loading: ${percent.toFixed(0)}%`;
        } else {
            status.textContent = "Loading model...";
        }

    }, (error) => {
        console.error("VRM loading failed:", error);
        status.textContent = "Model Load Error";
    }
);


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

    controls.update();

    renderer.render(scene, camera);
}

animate();


// 画面サイズ変更
function resize() {

    const width = container.clientWidth;
    const height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
}

window.addEventListener("resize", resize);


// ボタン押下
document.getElementById("reset-camera").onclick = () => {
    camera.position.set(0, 1.5, 5);
    controls.target.set(0, 1, 0);

    controls.update();
};