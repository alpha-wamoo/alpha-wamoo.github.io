import * as THREE from "three";

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

import {
    VRMLoaderPlugin,
    VRMUtils
} from "@pixiv/three-vrm";


// 基本設定
let blinkTimer = 0;
let blinkDuration = 0;
let nextBlinkTime = 2;
let isBlinking = false;
/**@type {VrmExpressionManager} */
let vrmExpressionManager = null;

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

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

renderer.setSize(
    container.clientWidth,
    container.clientHeight
);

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
let currentVrm = null;
const loader = new GLTFLoader();

loader.register((parser) => {
    return new VRMLoaderPlugin(parser);
});

loader.load(
    "./models/sample.vrm",

    (gltf) => {

        // VRMオブジェクトを取得
        const vrm = gltf.userData.vrm;

        // VRM 0.x形式の向きを調整
        VRMUtils.rotateVRM0(vrm);

        // シーンに追加
        currentVrm = vrm;
        scene.add(vrm.scene);
        vrmExpressionManager = new VrmExpressionManager(vrm, {
            neutral: "neutral",
            happy: "happy",
            angry: "angry",
            relaxed: "relaxed",
            sad: "sad",
            surprised: "Surprised"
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
            button.onClick = () => vrmExpressionManager.setExpression(exprKey);

            document.getElementById("controls").appendChild(button);
        };
    },

    (progress) => {

        if (progress.total > 0) {
            const percent =
                progress.loaded / progress.total * 100;

            status.textContent =
                `Loading: ${percent.toFixed(0)}%`;
        } else {
            status.textContent = "Loading model...";
        }

    },

    (error) => {

        console.error("VRM loading failed:", error);

        status.textContent = "Model Load Error";
    }
);


// アニメーション
const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const deltaTime = clock.getDelta();

    if (currentVrm) {
        currentVrm.update(deltaTime);

        blinkTimer += deltaTime;
        if (!isBlinking && blinkTimer >= nextBlinkTime) {
            isBlinking = true;
            blinkDuration = 0;
        }

        if (isBlinking) {
            blinkDuration += deltaTime;

            // まばたきの開閉
            const blinkValue = Math.sin(Math.PI * blinkDuration / 0.15);
            currentVrm.expressionManager.setValue("blink", blinkValue);

            if (blinkDuration >= 0.15) {
                isBlinking = false;
                blinkTimer = 0;
                nextBlinkTime = 2 + Math.random() * 3;

                currentVrm.expressionManager.setValue("blink", 0);
            }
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
document.getElementById("reset-camera").addEventListener("click", () => {
    camera.position.set(0, 1.5, 5);
    controls.target.set(0, 1, 0);

    controls.update();
});

document.getElementById("expression-normal").addEventListener("click", () => {
    if (!currentVrm) return;

    currentVrm.expressionManager.setValue(
        "happy",
        0
    );
});

document.getElementById("expression-happy").addEventListener("click", () => {
    if (!currentVrm) return;

    currentVrm.expressionManager.setValue(
        "happy",
        1
    );
});

class VrmExpressionManager {
    /**@type {{[key: string]: string}} */
    availableExpressions = {};
    vrm;
    manager;

    /**
     * @constructor
     * @param {THREE.VRM} vrm 
     * @param {{[key: string]: string}} availableExpressions 
     */
    constructor(vrm, availableExpressions){
        this.vrm = vrm;
        this.manager = vrm.expressionManager;
        this.availableExpressions = availableExpressions;
    }

    /**
     * 
     * @param {string} key 
     * @returns {undefined}
     */
    setExpression(key){
        if (!this.vrm) return;

        const name = this.availableExpressions[key];
        if (!name) return;

        const expressions = Object.values(this.expressions);
        for (const expression of expressions) {
            this.manager.setValue(
                expression,
                expression === name ? 1 : 0
            );
        }
    }

    /**
     * @returns {string[]}
     */
    getAvailableExpressionNames(){
        return Object.values(this.availableExpressions);
    }

    /**
     * @returns {string[]}
     */
    getAvailableExpressionKeys(){
        return Object.keys(this.availableExpressions);
    }

    /**
     * @param {string} key 
     * @returns {string|null}
     */
    getExpressionName(key){
        if (!this.vrm) return null;
        const exprName = this.availableExpressions[key];
        if (!exprName) return null;

        return exprName;
    }
}