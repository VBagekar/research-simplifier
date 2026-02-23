import * as pdfjsLib from "../libs/pdf.mjs";

pdfjsLib.GlobalWorkerOptions.workerSrc =
    chrome.runtime.getURL("libs/pdf.worker.mjs");

// small helper to avoid freezing UI
function sleep(ms) {
    return new Promise(res => setTimeout(res, ms));
}

export async function extractPDFTextFromBuffer(buffer) {

    const loadingTask = pdfjsLib.getDocument({
        data: buffer,
        useSystemFonts: true
    });

    const pdf = await loadingTask.promise;

    let fullText = "";

    // IMPORTANT: read only first 8 pages initially
    const maxPages = Math.min(pdf.numPages, 2);

    for (let i = 1; i <= maxPages; i++) {
      

        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent({
    disableCombineTextItems: true,
    includeMarkedContent: false
});


        let lastY = null;
let line = "";

for (const item of textContent.items) {

    const y = item.transform[5];

    if (lastY === null || Math.abs(lastY - y) < 2) {
        line += item.str + " ";
    } else {
        fullText += line + "\n";
        line = item.str + " ";
    }

    lastY = y;
}


        fullText += line + "\n\n";

        // prevent UI freeze
        await sleep(50);

        // stop early if references detected
        if (fullText.toLowerCase().includes("references")) {
            break;
        }
    }

    return fullText;
}
