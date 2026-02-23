import { pipeline, env } from '../libs/transformers/transformers.min.js';

// Tell transformers NOT to download anything
env.allowRemoteModels = false;

// VERY IMPORTANT: disable browser cache (Chrome extension bug workaround)
env.useBrowserCache = false;

// Set local model directory
env.localModelPath = chrome.runtime.getURL('models/');

let extractor = null;

export async function loadModel() {

    if (extractor) return extractor;

    // Force WASM backend (most stable inside extensions)
    env.backends.onnx.wasm.simd = true;
    env.backends.onnx.wasm.numThreads = 1;

    extractor = await pipeline(
        'feature-extraction',
        'all-MiniLM-L6-v2',
        {
            local_files_only: true,
            progress_callback: (x) => console.log("MODEL:", x)
        }
    );

    return extractor;
}

export async function getEmbedding(text) {
    const model = await loadModel();
    const output = await model(text, { pooling: "mean", normalize: true });
    return output.data;
}