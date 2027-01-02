import * as THREE from "three";
import { RendererError } from "./Errors/index.js";

/**
 * WebGLRendererの生成と管理を担当するクラス
 */
export default class Renderer {

    constructor(container, statusElement = null, onError = null) {
        this.container = container;
        this.statusElement = statusElement;
        this.onError = onError;

        try {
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
        } catch (error) {
            throw new RendererError("Failed to initialize WebGL renderer", error);
        }
    }

    /**
     * WebGL Contextのイベントを設定
     */
    #setupContextEvents() {
        this.renderer.domElement.addEventListener(
            "webglcontextlost",
            (event) => {
                event.preventDefault();

                const error = new RendererError("WebGL context was lost");
                console.error(error);

                if (this.statusElement) {
                    this.statusElement.textContent = "WebGL Context Lost";
                }

                this.onError?.(error);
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
        try {
            this.renderer.setSize(width, height);
        } catch (error) {
            throw new RendererError("Failed to resize renderer", error);
        }
    }

    /**
     * Sceneを描画
     */
    render(scene, camera) {
        try {
            this.renderer.render(scene, camera);
        } catch (error) {
            throw new RendererError("Failed to render scene", error);
        }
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
        try {
            this.renderer.dispose();
            this.domElement.remove();
        } catch (error) {
            throw new RendererError("Failed to dispose renderer", error);
        }
    }
}
