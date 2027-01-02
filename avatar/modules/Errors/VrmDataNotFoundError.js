import AppError from "./AppError.js";

/**
 * GLTF内にVRMデータが見つからなかったことを表すエラー
 */
export default class VrmDataNotFoundError extends AppError {

    /**
     * @param {string} path
     */
    constructor(path) {
        super(
            `VRM data not found in GLTF: ${path}`,
            { code: "VRM_DATA_NOT_FOUND" }
        );

        this.path = path;
    }
}
