import AppError from "./AppError.js";

/**
 * Rendererの初期化・実行に失敗したことを表すエラー
 */
export default class RendererError extends AppError {

    /**
     * @param {string} message
     * @param {unknown} [cause]
     */
    constructor(message = "Renderer operation failed", cause = undefined) {
        super(message, {
            code: "RENDERER_ERROR",
            cause
        });
    }
}
