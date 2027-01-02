export default class ErrorManager {

    /**
     * @constructor
     * @param {HTMLElement} container
     * @param {HTMLElement} titleElement
     * @param {HTMLElement} detailsElement
     */
    constructor(container, titleElement, detailsElement) {
        this.container = container;
        this.titleElement = titleElement;
        this.detailsElement = detailsElement;
    }

    /**
     * エラーを画面に表示
     * @param {*} error
     * @param {string} [title]
     * @returns {void}
     */
    show(error, title = null) {
        const errorTitle = title ||
            (error instanceof Error ? error.name : "Error");
        const details = this.formatError(error);

        this.titleElement.textContent = errorTitle;
        this.detailsElement.textContent = details;
        this.container.hidden = false;

        console.error(errorTitle, error);
    }

    /**
     * エラー表示をクリア
     * @returns {void}
     */
    clear() {
        this.container.hidden = true;
        this.titleElement.textContent = "";
        this.detailsElement.textContent = "";
    }

    /**
     * エラー情報を文字列化
     * @param {*} error
     * @returns {string}
     */
    formatError(error) {
        if (!(error instanceof Error)) return String(error);

        let details = `${error.name}: ${error.message}`;

        if (error.stack) {
            details += `\\n\\n${error.stack}`;
        }

        if (error.cause) {
            details += `\\n\\nCaused by:\\n${this.formatError(error.cause)}`;
        }

        return details;
    }
}
