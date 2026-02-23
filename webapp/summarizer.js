import { pipeline } from "./libs/transformers/transformers.min.js";

let embedder = null;

// load MiniLM locally
async function loadModel(statusCallback) {
    if (!embedder) {
        statusCallback("Loading local AI model (first time takes ~1 min)...");
        embedder = await pipeline(
            "feature-extraction",
            "./models/all-MiniLM-L6-v2",
            { local_files_only: true }
        );
    }
    return embedder;
}

// split document into sentences
function splitSentences(text) {
    return text
        .replace(/\n+/g, " ")
        .split(/(?<=[.?!])\s+/)
        .filter(s => s.length > 40 && s.length < 400);
}

// cosine similarity
function cosine(a, b) {
    let dot = 0, normA = 0, normB = 0;

    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        normA += a[i] * a[i];
        normB += b[i] * b[i];
    }

    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}

// create summary
export async function generateSummary(text, statusCallback) {

    const model = await loadModel(statusCallback);

    statusCallback("Breaking document into sentences...");
    const sentences = splitSentences(text);

    if (sentences.length < 5)
        return "Document too small to summarize.";

    statusCallback("Understanding sentences with AI...");

    // embed every sentence
    const embeddings = [];
    for (let i = 0; i < sentences.length; i++) {
        statusCallback(`Analyzing sentence ${i+1}/${sentences.length}`);
        const output = await model(sentences[i]);
        embeddings.push(output.data);
    }

    statusCallback("Finding most important ideas...");

    // score each sentence
    const scores = new Array(sentences.length).fill(0);

    for (let i = 0; i < sentences.length; i++) {
        for (let j = 0; j < sentences.length; j++) {
            if (i !== j) {
                scores[i] += cosine(embeddings[i], embeddings[j]);
            }
        }
    }

    // rank sentences
    const ranked = sentences
        .map((s, i) => ({ sentence: s, score: scores[i] }))
        .sort((a, b) => b.score - a.score);

    statusCallback("Writing summary...");

    const summarySentences = ranked.slice(0, 8).map(x => x.sentence);

    return summarySentences.join("\n\n");
}