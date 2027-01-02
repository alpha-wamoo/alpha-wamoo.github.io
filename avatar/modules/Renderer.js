
import * as THREE from "three";

/**
 * WebGLRendererの生成と管理を担当するクラス
 */
export default class Renderer {

    constructor(container, statusElement = null) {
        this.container = container;
        this.statusElement = statusElement;

        this.renderer = new THREE.WebGLRenderer({
            antialias: true
        });

        this.renderer.setPixelRatio(
            Math.min(window.devicePixelRatio, 2)
        );

        this.renderer.setSize(
            container.clientWidth,
            container.clientHeight
        );

        this.renderer.outputColorSpace = THREE.SRGBColorSpace;

        this.#setupContextEvents();

        container.appendChild(this.renderer.domElement);
    }

    /**
     * WebGL Contextのイベントを設定
     */
    #setupContextEvents() {

        this.renderer.domElement.addEventListener(
            "webglcontextlost",
            (event) => {
                event.preventDefault();

                console.error("WebGL context lost");

                if (this.statusElement) {
                    this.statusElement.textContent = "WebGL Context Lost";
                }
            }
        );

        this.renderer.domElement.addEventListener(
            "webglcontextrestored",
            () => {
                console.log("WebGL context restored");
            }
        );
    }

    /**
     * 描画サイズを変更
     */
    resize(width, height) {
        this.renderer.setSize(width, height);
    }

    /**
     * Sceneを描画
     */
    render(scene, camera) {
        this.renderer.render(scene, camera);
    }

    /**
     * DOM要素を取得
     */
    get domElement() {
        return this.renderer.domElement;
    }

    /**
     * WebGLRenderer本体を取得
     */
    get instance() {
        return this.renderer;
    }

    /**
     * リソースを解放
     */
    dispose() {
        this.renderer.dispose();
        this.domElement.remove();
    }
};
