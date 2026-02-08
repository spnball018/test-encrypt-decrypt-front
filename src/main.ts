import { HybridEncryptionClient } from './HybridEncryption';

const BACKEND_URL = '/api/v1';

import { publicKey } from './publicKey';

async function initApp() {
    const submitResult = document.getElementById('submitResult') as HTMLPreElement;
    const searchResult = document.getElementById('searchResult') as HTMLPreElement;

    try {
        console.log("Using Embedded Public Key (from file)...");
        console.log("Public Key Length:", publicKey.length);

        // Initialize Bridge
        const bridge = new HybridEncryptionClient(publicKey);

        // 1. Handle Submit
        const submitForm = document.getElementById('submitForm') as HTMLFormElement;
        if (submitForm) {
            submitForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                submitResult.textContent = 'Processing...';

                try {
                    const formData = new FormData(submitForm);
                    const nid = formData.get('nid') as string;

                    console.log(`Encrypting NID: ${nid}`);
                    const payload = await bridge.encrypt(nid);

                    console.log("Submitting payload...", payload);
                    const res = await fetch(`${BACKEND_URL}/submit-user-profile`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });

                    const contentType = res.headers.get("content-type");
                    if (contentType && contentType.indexOf("application/json") !== -1) {
                        const data = await res.json();
                        submitResult.textContent = JSON.stringify(data, null, 2);
                    } else {
                        const text = await res.text();
                        console.error("Non-JSON response:", text);
                        submitResult.textContent = `Error: Received non-JSON response (${res.status}). Check console for details.`;
                        if (text.includes("<!doctype html>")) {
                            alert("Error: API Request returned HTML. Ensure Backend is running and Proxy is configured.");
                        }
                    }
                } catch (err: any) {
                    console.error(err);
                    submitResult.textContent = `Error: ${err.message}`;
                }
            });
        }

        // 2. Handle Search
        const searchForm = document.getElementById('searchForm') as HTMLFormElement;
        if (searchForm) {
            searchForm.addEventListener('submit', async (e) => {
                e.preventDefault();
                searchResult.textContent = 'Searching...';

                try {
                    const formData = new FormData(searchForm);
                    const nid = formData.get('searchNid') as string;

                    console.log(`Searching NID: ${nid}`);
                    const res = await fetch(`${BACKEND_URL}/search?nid=${nid}`);
                    const data = await res.json();

                    searchResult.textContent = JSON.stringify(data, null, 2);
                } catch (err: any) {
                    console.error(err);
                    searchResult.textContent = `Error: ${err.message}`;
                }
            });
        }

    } catch (err: any) {
        console.error("Initialization failed:", err);
        if (submitResult) {
            submitResult.textContent = `Initialization Error: ${err.message}. Is Backend running?`;
        }
    }
}

initApp();
