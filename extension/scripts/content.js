chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {

    if (request.action === "extractText") {

        try {

            // Remove unwanted elements
            const unwanted = document.querySelectorAll(
                "nav, header, footer, aside, script, style, noscript, form, button"
            );

            unwanted.forEach(el => el.remove());

            // Collect readable blocks
            const elements = document.querySelectorAll("article, main, section, div, p, span, li");

            let text = "";

            elements.forEach(el => {

                const content = el.innerText?.trim();

                if (!content) return;

                // ignore short UI text
                if (content.length < 80) return;

                // ignore navigation-like words
                const badWords = [
                    "cookie",
                    "sign up",
                    "log in",
                    "subscribe",
                    "advertisement",
                    "privacy policy",
                    "terms of use"
                ];

                const lower = content.toLowerCase();
                if (badWords.some(word => lower.includes(word))) return;

                text += content + "\n\n";
            });

            // normalize spacing
            text = text.replace(/\n\s*\n/g, "\n\n");

            sendResponse({ text });

        } catch (error) {
            console.error(error);
            sendResponse({ text: "" });
        }
    }

    return true;
});
