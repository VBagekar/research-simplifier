import { getEmbedding, loadModel } from './localNLP.js';

// ---------------- SPLIT TEXT INTO SENTENCES ----------------
function splitSentences(text) {
    return text
        .replace(/\n/g, " ")
        .split(/(?<=[.?!])\s+/)
        .filter(s => s.length > 40 && s.length < 400);
}

// ---------------- COSINE SIMILARITY ----------------
function cosineSimilarity(a, b) {
    let dot = 0;
    let magA = 0;
    let magB = 0;

    for (let i = 0; i < a.length; i++) {
        dot += a[i] * b[i];
        magA += a[i] * a[i];
        magB += b[i] * b[i];
    }

    magA = Math.sqrt(magA);
    magB = Math.sqrt(magB);

    return dot / (magA * magB + 1e-8);
}

// ---------------- MAIN SUMMARIZER ----------------
export async function generateSummary(articleText, statusCallback) {

    statusCallback("Loading local AI model (first run takes ~1 min)...");

    await loadModel();

    statusCallback("Reading paper content...");

    const sentences = splitSentences(articleText);

    // Limit for performance
    const usableSentences = sentences.slice(0, 40);

    // Convert each sentence → embedding
    const embeddings = [];

    for (let i = 0; i < usableSentences.length; i++) {
        statusCallback(`Understanding paper (${i+1}/${usableSentences.length})...`);

        const embedding = await getEmbedding(usableSentences[i]);
        embeddings.push(embedding);
    }

    // Score sentences by similarity to all others
    const scores = new Array(usableSentences.length).fill(0);

    for (let i = 0; i < embeddings.length; i++) {
        for (let j = 0; j < embeddings.length; j++) {
            if (i !== j) {
                scores[i] += cosineSimilarity(embeddings[i], embeddings[j]);
            }
        }
    }

    // Pick top 6 important sentences
    const ranked = usableSentences
        .map((sentence, i) => ({
            sentence,
            score: scores[i],
            index: i
        }))
        .sort((a, b) => b.score - a.score)
        .slice(0, 6)
        .sort((a, b) => a.index - b.index);

    const summary = ranked.map(s => s.sentence).join(" ");

    return "📄 Simplified Summary:\n\n" + summary;
}