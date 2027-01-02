/**
 * アプリケーション固有エラーの基底クラス
 */
export default class AppError extends Error {

    /**
     * @param {string} message
     * @param {{code?: string, cause?: unknown}} [options]
     */
    constructor(message, { code = "APP_ERROR", cause } = {}) {
        super(message, cause === undefined ? undefined : { cause });

        this.name = new.target.name;
        this.code = code;
    }
}
