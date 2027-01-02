import AppError from "./AppError.js";

/**
 * VRMモデルの読み込みに失敗したことを表すエラー
 */
export default class VrmLoadError extends AppError {

    /**
     * @param {string} path
     * @param {unknown} [cause]
     */
    constructor(path, cause = undefined) {
        super(
            `Failed to load VRM model: ${path}`,
            {
                code: "VRM_LOAD_FAILED",
                cause
            }
        );

        this.path = path;
    }
}
