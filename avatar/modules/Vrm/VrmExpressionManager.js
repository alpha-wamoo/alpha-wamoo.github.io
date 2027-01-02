export default class VrmExpressionManager {
    /**@type {{[key: string]: string}} */
    availableExpressions = {};
    vrm;
    manager;

    /**
     * @constructor
     * @param {import("@pixiv/three-vrm").VRM} vrm 
     * @param {{[key: string]: string}} availableExpressions 
     */
    constructor(vrm, availableExpressions){
        this.vrm = vrm;
        this.manager = vrm.expressionManager;
        this.availableExpressions = availableExpressions;
    }

    /**
     * 
     * @param {string} key 
     * @returns {undefined}
     */
    setExpression(key){
        if (!this.vrm) return;

        const name = this.getExpressionName(key);
        if (!name) return;

        const expressionNames = Object.values(this.availableExpressions);
        for (const exprName of expressionNames) {
            this.manager.setValue(
                exprName,
                exprName === name ? 1 : 0
            );
        }
    }

    /**
     * @returns {string[]}
     */
    getAvailableExpressionNames(){
        return Object.values(this.availableExpressions);
    }

    /**
     * @returns {string[]}
     */
    getAvailableExpressionKeys(){
        return Object.keys(this.availableExpressions);
    }

    /**
     * @param {string} key 
     * @returns {string|null}
     */
    getExpressionName(key){
        if (!this.vrm) return null;
        const exprName = this.availableExpressions[key];
        if (!exprName) return null;

        return exprName;
    }
};