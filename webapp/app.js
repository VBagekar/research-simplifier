import * as ort from './libs/onnx/ort.min.js';

ort.env.wasm.wasmPaths = './libs/onnx/';
import { extractPDFTextFromBuffer } from "./pdfExtractor.js";
import { generateSummary } from "./summarizer.js";

const analyzeBtn = document.getElementById("analyzeBtn");
const upload = document.getElementById("pdfUpload");
const output = document.getElementById("output");

let articleText = "";

// analyze PDF
analyzeBtn.onclick = async () => {

    if (!upload.files.length) {
        output.innerText = "Please upload a PDF.";
        return;
    }

    output.innerText = "Reading PDF...";

    const file = upload.files[0];
    const buffer = await file.arrayBuffer();

    // extract text
    articleText = await extractPDFTextFromBuffer(buffer);

    if (!articleText || articleText.length < 200) {
        output.innerText = "Could not read this paper.";
        return;
    }

    // summarize
    const summary = await generateSummary(articleText, (status) => {
        output.innerText = status;
    });

    output.innerText = summary;
};