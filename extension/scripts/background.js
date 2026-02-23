import { pipeline, env } from '../libs/transformers/transformers.min.js';

env.allowRemoteModels = false;
env.useBrowserCache = false;
env.localModelPath = chrome.runtime.getURL('models/');

let summarizer = null;

async function loadModel() {
    if (!summarizer) {
        console.log("Loading AI model...");

        summarizer = await pipeline(
            'feature-extraction',
            'all-MiniLM-L6-v2',
            { local_files_only: true }
        );

        console.log("AI model ready");
    }
    return summarizer;
}

// Listen to popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

    if (request.action === "summarize") {

        (async () => {
            const model = await loadModel();

            const result = await model(request.text.slice(0, 2000), {
                pooling: "mean",
                normalize: true
            });

            // Very simple extractive summary
            const sentences = request.text.split(".");
            const summary = sentences.slice(0, 6).join(".") + ".";

            sendResponse({ summary });

        })();

        return true; // keep channel open
    }
});