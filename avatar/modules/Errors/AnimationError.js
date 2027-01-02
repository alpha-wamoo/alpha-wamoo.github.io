import AppError from "./AppError.js";

/**
 * アニメーションの読み込み・再生・更新に失敗したことを表すエラー
 */
export default class AnimationError extends AppError {

    /**
     * @param {string} message
     * @param {{code?: string, cause?: unknown, path?: string}} [options]
     */
    constructor(message = "Animation operation failed", {
        code = "ANIMATION_ERROR",
        cause = undefined,
        path = undefined
    } = {}) {
        super(message, { code, cause });

        this.path = path;
    }
}
