export default class ErrorManager {

    /**
     * @private @constructor
     * @param {*} container 
     * @param {*} titleElement 
     * @param {*} detailsElement 
     */
    constructor(container, titleElement, detailsElement) {
        this.container = container;
        this.titleElement = titleElement;
        this.detailsElement = detailsElement;
    }

    /**
     * - エラー表示
     * @public @method
     * @param {Error} error 
     */
    show(error) {
        const details = this.formatError(error);

        this.titleElement.textContent = error.name || "Error";
        this.detailsElement.textContent = details;

        this.container.hidden = false;

        console.error(error.name, error);
    }

    /**
     * - エラー表示をクリア
     * @public @method
     * @returns {void}
     */
    clear() {
        this.container.hidden = true;
        this.titleElement.textContent = "";
        this.detailsElement.textContent = "";
    }

    /**
     * - エラー情報を文字列化
     * @public @method
     * @param {*} error 
     * @returns {string}
     */
    formatError(error) {
        if (!(error instanceof Error)) return String(error);

        let details = `${error.name}: ${error.message}`;
        if (error.stack) {
            details += `\n\n${error.stack}`;
        }
        if (error.cause) {
            details += `\n\nCaused by:\n${this.formatError(error.cause)}`;
        }

        return details;
    }
}