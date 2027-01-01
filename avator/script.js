import * as THREE from "three";

// ==============================
// 基本設定
// ==============================

const container = document.getElementById("canvas-container");
const status = document.getElementById("status");

// Scene：3D空間
const scene = new THREE.Scene();

scene.background = new THREE.Color(0x10131c);

// Camera：視点
const camera = new THREE.PerspectiveCamera(
    35,
    container.clientWidth / container.clientHeight,
    0.1,
    100
);

camera.position.set(0, 1.5, 5);

// Renderer：描画装置
const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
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


// ==============================
// ライティング
// ==============================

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


// ==============================
// 仮キャラクター
// ==============================

// キャラクター全体をまとめるGroup
const character = new THREE.Group();

scene.add(character);

// 頭
const headGeometry = new THREE.SphereGeometry(
    0.45, 32, 32
);

const headMaterial = new THREE.MeshStandardMaterial({
    color: 0xe8c5b5,
    roughness: 0.8
});

const head = new THREE.Mesh(
    headGeometry,
    headMaterial
);

head.position.y = 1.6;
character.add(head);

// 身体
const bodyGeometry = new THREE.CapsuleGeometry(
    0.35, 0.8, 8, 16
);

const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0x7185b5,
    roughness: 0.8
});

const body = new THREE.Mesh(
    bodyGeometry,
    bodyMaterial
);

body.position.y = 0.65;
character.add(body);


// ==============================
// アニメーション
// ==============================

function animate() {
    requestAnimationFrame(animate);

    // 仮の動作：左右にゆっくり回転
    character.rotation.y += 0.005;

    renderer.render(scene, camera);
}

animate();


// ==============================
// 画面サイズ変更
// ==============================

function resize() {
    const width = container.clientWidth;
    const height = container.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
}

window.addEventListener("resize", resize);


// ==============================
// カメラリセット
// ==============================

document.getElementById("reset-camera")
    .addEventListener("click", () => {

        camera.position.set(0, 1.5, 5);
        camera.lookAt(0, 1, 0);

    });

status.textContent = "3D Ready";