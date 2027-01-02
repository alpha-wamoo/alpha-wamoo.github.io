
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const MODEL_DIR = path.resolve("avatar/models");
const MAX_DIMENSION = 1024;
const OUTPUT_SUFFIX = "_optimized";

const GLB_MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

function align4(value) {
    return (value + 3) & ~3;
}

function makeChunk(type, data) {
    const paddedLength = align4(data.length);
    const paddingByte = type === JSON_CHUNK ? 0x20 : 0x00;
    const chunk = Buffer.alloc(8 + paddedLength, paddingByte);

    chunk.writeUInt32LE(paddedLength, 0);
    chunk.writeUInt32LE(type, 4);
    data.copy(chunk, 8);

    return chunk;
}

function parseGlb(buffer) {
    if (
        buffer.readUInt32LE(0) !== GLB_MAGIC ||
        buffer.readUInt32LE(4) !== 2
    ) {
        throw new Error("GLB version 2ではありません。");
    }

    const declaredLength = buffer.readUInt32LE(8);

    if (declaredLength !== buffer.length) {
        throw new Error("GLBのファイルサイズが一致しません。");
    }

    const chunks = [];
    let offset = 12;

    while (offset < buffer.length) {
        const length = buffer.readUInt32LE(offset);
        const type = buffer.readUInt32LE(offset + 4);

        chunks.push({
            type,
            data: buffer.subarray(offset + 8, offset + 8 + length)
        });

        offset += 8 + length;
    }

    const jsonChunk = chunks.find(c => c.type === JSON_CHUNK);
    const binChunk = chunks.find(c => c.type === BIN_CHUNK);

    if (!jsonChunk || !binChunk) {
        throw new Error("JSONまたはBINチャンクが見つかりません。");
    }

    const gltf = JSON.parse(
        jsonChunk.data.toString("utf8").replace(/\0+$/, "").trim()
    );

    return { gltf, bin: binChunk.data, chunks };
}

async function optimizeImage(imageBuffer, mimeType) {
    const metadata = await sharp(imageBuffer).metadata();

    if (!metadata.width || !metadata.height) {
        throw new Error("画像サイズを取得できません。");
    }

    if (
        metadata.width <= MAX_DIMENSION &&
        metadata.height <= MAX_DIMENSION
    ) {
        return null;
    }

    let pipeline = sharp(imageBuffer).resize({
        width: MAX_DIMENSION,
        height: MAX_DIMENSION,
        fit: "inside",
        withoutEnlargement: true
    });

    if (mimeType === "image/png") {
        pipeline = pipeline.png({
            compressionLevel: 9
        });
    } else if (mimeType === "image/jpeg") {
        pipeline = pipeline.jpeg({
            quality: 88,
            mozjpeg: true
        });
    } else {
        throw new Error(`未対応の画像形式: ${mimeType}`);
    }

    const output = await pipeline.toBuffer();

    console.log(
        `  ${metadata.width}x${metadata.height} → ` +
        `${(await sharp(output).metadata()).width}x` +
        `${(await sharp(output).metadata()).height}`
    );

    return output;
}

async function optimizeVrm(inputPath) {
    const original = await fs.readFile(inputPath);
    const { gltf, bin, chunks } = parseGlb(original);

    if (!gltf.buffers?.length) {
        throw new Error("GLBのbuffer情報がありません。");
    }

    const images = gltf.images ?? [];
    const editsByView = new Map();

    for (const image of images) {
        if (image.bufferView === undefined) {
            continue;
        }

        const viewIndex = image.bufferView;
        const view = gltf.bufferViews?.[viewIndex];

        if (!view || (view.buffer ?? 0) !== 0) {
            throw new Error(`画像のbufferView ${viewIndex}が不正です。`);
        }

        if (editsByView.has(viewIndex)) {
            continue;
        }

        const start = view.byteOffset ?? 0;
        const end = start + view.byteLength;

        if (start < 0 || end > bin.length) {
            throw new Error(`画像の範囲が不正です: ${viewIndex}`);
        }

        const mimeType = image.mimeType;

        if (!["image/png", "image/jpeg"].includes(mimeType)) {
            console.log(`  Skip: ${mimeType ?? "unknown"}`);
            continue;
        }

        const imageBuffer = bin.subarray(start, end);
        const optimized = await optimizeImage(imageBuffer, mimeType);

        if (optimized) {
            editsByView.set(viewIndex, {
                viewIndex,
                start,
                end,
                data: optimized
            });

            console.log(
                `  Image ${viewIndex}: ` +
                `${(imageBuffer.length / 1024).toFixed(1)} KB → ` +
                `${(optimized.length / 1024).toFixed(1)} KB`
            );
        }
    }

    if (editsByView.size === 0) {
        console.log("縮小対象の画像はありません。");
        return original;
    }

    const edits = [...editsByView.values()]
        .sort((a, b) => a.start - b.start);

    for (let i = 1; i < edits.length; i++) {
        if (edits[i].start < edits[i - 1].end) {
            throw new Error("画像のbufferViewが重複しています。");
        }
    }

    const imageViewIndices = new Set(
        edits.map(edit => edit.viewIndex)
    );

    const deltas = edits.map(edit => ({
        end: edit.end,
        delta: align4(edit.data.length) - (edit.end - edit.start)
    }));

    function shiftBefore(position) {
        let shift = 0;

        for (const item of deltas) {
            if (item.end <= position) {
                shift += item.delta;
            }
        }

        return shift;
    }

    // 画像以外のbufferViewも新しい位置に合わせる
    for (let i = 0; i < gltf.bufferViews.length; i++) {
        const view = gltf.bufferViews[i];

        if ((view.buffer ?? 0) !== 0) {
            continue;
        }

        const start = view.byteOffset ?? 0;
        const end = start + view.byteLength;

        if (imageViewIndices.has(i)) {
            continue;
        }

        for (const edit of edits) {
            if (start < edit.end && end > edit.start) {
                throw new Error(
                    `画像と別のbufferViewが重複しています: ${i}`
                );
            }
        }

        view.byteOffset = start + shiftBefore(start);
    }

    // BINチャンクを再構築
    const parts = [];
    let cursor = 0;

    for (const edit of edits) {
        parts.push(bin.subarray(cursor, edit.start));

        const newOffset = edit.start + shiftBefore(edit.start);
        const paddedLength = align4(edit.data.length);

        const view = gltf.bufferViews[edit.viewIndex];
        view.byteOffset = newOffset;
        view.byteLength = edit.data.length;

        parts.push(edit.data);

        const padding = paddedLength - edit.data.length;
        if (padding > 0) {
            parts.push(Buffer.alloc(padding));
        }

        cursor = edit.end;
    }

    parts.push(bin.subarray(cursor));

    const newBin = Buffer.concat(parts);

    const totalDelta = deltas.reduce(
        (sum, item) => sum + item.delta,
        0
    );

    gltf.buffers[0].byteLength += totalDelta;

    // GLBの各チャンクを再構築
    const newChunks = chunks.map(chunk => {
        if (chunk.type === JSON_CHUNK) {
            return makeChunk(
                JSON_CHUNK,
                Buffer.from(JSON.stringify(gltf), "utf8")
            );
        }

        if (chunk.type === BIN_CHUNK) {
            return makeChunk(BIN_CHUNK, newBin);
        }

        return makeChunk(chunk.type, chunk.data);
    });

    const totalLength = 12 +
        newChunks.reduce((sum, chunk) => sum + chunk.length, 0);

    const header = Buffer.alloc(12);
    header.writeUInt32LE(GLB_MAGIC, 0);
    header.writeUInt32LE(2, 4);
    header.writeUInt32LE(totalLength, 8);

    return Buffer.concat([header, ...newChunks]);
}

async function findVrmFiles(directory) {
    const results = [];

    for (const entry of await fs.readdir(directory, {
        withFileTypes: true
    })) {
        const fullPath = path.join(directory, entry.name);

        if (entry.isDirectory()) {
            results.push(...await findVrmFiles(fullPath));
        } else if (
            entry.isFile() &&
            entry.name.toLowerCase().endsWith(".vrm") &&
            !entry.name.toLowerCase().endsWith(
                `${OUTPUT_SUFFIX}.vrm`
            )
        ) {
            results.push(fullPath);
        }
    }

    return results;
}

async function main() {
    const files = await findVrmFiles(MODEL_DIR);

    console.log(`VRM files found: ${files.length}`);

    for (const inputPath of files) {
        console.log(`\nProcessing: ${inputPath}`);

        try {
            const output = await optimizeVrm(inputPath);

            const parsed = path.parse(inputPath);
            const outputPath = path.join(
                parsed.dir,
                `${parsed.name}${OUTPUT_SUFFIX}${parsed.ext}`
            );

            await fs.writeFile(outputPath, output);

            console.log(`Saved: ${outputPath}`);
        } catch (error) {
            console.error(`Failed: ${inputPath}`);
            console.error(error);
            process.exitCode = 1;
        }
    }
}

main().catch(error => {
    console.error(error);
    process.exitCode = 1;
});
