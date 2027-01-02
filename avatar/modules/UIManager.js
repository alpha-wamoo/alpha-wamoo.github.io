/**
 * 画面上のUI要素の生成と配置を管理する
 */
export default class UIManager {
    /**
     * @param {HTMLElement | null} container UI要素を配置するコンテナ
     */
    constructor(container) {
        this.container = container;
    }

    /**
     * ボタンを生成してコンテナ内に配置する
     * @param {object} options ボタンの設定
     * @param {string} options.id ボタンのHTML id
     * @param {string} options.label ボタンに表示するテキスト
     * @param {(event: MouseEvent) => void} options.onClick クリック時の処理
     * @returns {HTMLButtonElement | null} 配置したボタン。コンテナがない場合はnull
     */
    placeButton({ id, label, onClick }) {
        if (!this.container) return null;

        const button = document.createElement("button");
        button.id = id;
        button.textContent = label;
        button.addEventListener("click", onClick);

        this.container.appendChild(button);

        return button;
    }
}
