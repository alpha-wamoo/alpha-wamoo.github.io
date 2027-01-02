import AppError from "./AppError.js";

/**
 * カメラ制御の初期化・実行に失敗したことを表すエラー
 */
export default class CameraError extends AppError {

    /**
     * @param {string} message
     * @param {unknown} [cause]
     */
    constructor(message = "Camera operation failed", cause = undefined) {
        super(message, {
            code: "CAMERA_ERROR",
            cause
        });
    }
}
