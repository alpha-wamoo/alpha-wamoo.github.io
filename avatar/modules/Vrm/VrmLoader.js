
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import {
    VRMLoaderPlugin,
    VRMUtils
} from "@pixiv/three-vrm";

/**
 * VRMモデルの読み込みを担当するクラス
 */
export default class VrmLoader {

    constructor() {
        this.loader = new GLTFLoader();
        this.loader.register(
            parser => new VRMLoaderPlugin(parser)
        );
    }

    /**
     * VRMファイルを読み込む
     * @param {string} path VRMファイルのパス
     * @param {(progress: ProgressEvent) => void} onProgress 読み込み進捗コールバック
     * @returns {Promise<import("@pixiv/three-vrm").VRM>}
     */
    load(path, onProgress = null) {
        return new Promise((resolve, reject) => {

            this.loader.load(
                path,

                (gltf) => {
                    const vrm = gltf.userData.vrm;

                    if (!vrm) {
                        reject(new Error("VRM data not found in GLTF."));
                        return;
                    }

                    // VRM 0.x形式の向きを調整
                    VRMUtils.rotateVRM0(vrm);

                    resolve(vrm);
                },

                (progress) => {
                    if (onProgress) {
                        onProgress(progress);
                    }
                },

                (error) => {
                    reject(error);
                }
            );

        });
    }
}
