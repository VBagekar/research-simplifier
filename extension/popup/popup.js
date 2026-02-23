// -------------------- HELPERS --------------------

function getActiveTab() {
    return new Promise(resolve => {
        chrome.tabs.query({ active: true, currentWindow: true }, tabs => {
            resolve(tabs[0]);
        });
    });
}

function saveArticle(text) {
    return new Promise(resolve => {
        chrome.storage.local.set({ articleText: text }, resolve);
    });
}

// send text to background AI
async function summarizeWithAI(text, outputElement) {

    outputElement.innerText = "Sending paper to AI brain...";

    try {
        const response = await chrome.runtime.sendMessage({
            action: "summarize",
            text: text
        });

        if (!response || !response.summary) {
            outputElement.innerText = "AI could not generate summary.";
            return;
        }

        outputElement.innerText = response.summary;

    } catch (err) {
        console.error(err);
        outputElement.innerText = "AI processing failed.";
    }
}

// -------------------- SIMPLIFY WEBSITE --------------------

document.getElementById("simplifyBtn").addEventListener("click", async () => {

    const output = document.getElementById("output");
    output.innerText = "Preparing article...";

    const tab = await getActiveTab();

    try {

        // -------- ARXIV PDF --------
        if (tab.url.includes("arxiv.org/pdf/")) {

            output.innerText = "Downloading research paper...";

            let realPdfUrl = tab.url;
            if (!realPdfUrl.endsWith(".pdf")) {
                realPdfUrl += ".pdf";
            }

            const module = await import("../scripts/pdfExtractor.js");
            const text = await module.extractPDFText(realPdfUrl);

            if (!text || text.length < 200) {
                output.innerText = "Failed to read this paper.";
                return;
            }

            await saveArticle(text);
            await summarizeWithAI(text, output);
            return;
        }

        // -------- DIRECT PDF --------
        if (tab.url.toLowerCase().includes(".pdf")) {

            output.innerText = "Reading research paper PDF...";

            const module = await import("../scripts/pdfExtractor.js");
            const text = await module.extractPDFText(tab.url);

            if (!text || text.length < 200) {
                output.innerText = "Could not extract text from PDF.";
                return;
            }

            await saveArticle(text);
            await summarizeWithAI(text, output);
            return;
        }

        // -------- NORMAL WEBPAGE --------
        output.innerText = "Extracting webpage content...";

        await chrome.scripting.executeScript({
            target: { tabId: tab.id },
            files: ["scripts/content.js"]
        });

        chrome.tabs.sendMessage(tab.id, { action: "extractText" }, async (response) => {

            if (chrome.runtime.lastError || !response || !response.text) {
                output.innerText = "Could not read this page.";
                return;
            }

            const articleText = response.text;

            if (articleText.length < 200) {
                output.innerText = "Page does not contain readable content.";
                return;
            }

            await saveArticle(articleText);
            await summarizeWithAI(articleText, output);
        });

    } catch (err) {
        console.error(err);
        output.innerText = "Error while processing this page.";
    }
});

// -------------------- UPLOAD PDF --------------------

document.getElementById("uploadBtn").addEventListener("click", async () => {

    const fileInput = document.getElementById("pdfUpload");
    const output = document.getElementById("output");

    if (!fileInput.files.length) {
        output.innerText = "Please select a PDF first.";
        return;
    }

    output.innerText = "Reading PDF file...";

    try {
        const file = fileInput.files[0];
        const arrayBuffer = await file.arrayBuffer();

        const module = await import("../scripts/pdfExtractor.js");
        const text = await module.extractPDFTextFromBuffer(arrayBuffer);

        if (!text || text.length < 200) {
            output.innerText = "Could not read this PDF.";
            return;
        }

        await saveArticle(text);
        await summarizeWithAI(text, output);

    } catch (err) {
        console.error(err);
        output.innerText = "Failed to process uploaded PDF.";
    }
});