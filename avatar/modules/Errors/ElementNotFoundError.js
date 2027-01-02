import AppError from "./AppError.js";

/**
 * 必須DOM要素が見つからなかったことを表すエラー
 */
export default class ElementNotFoundError extends AppError {

    /**
     * @param {string} elementId
     */
    constructor(elementId) {
        super(
            `Required DOM element not found: #${elementId}`,
            { code: "ELEMENT_NOT_FOUND" }
        );

        this.elementId = elementId;
    }
}
