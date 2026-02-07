import { UpPassBridge } from './UpPassBridge';

const BACKEND_URL = '/api/v1';

const PUBLIC_KEY_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAvBTFquQGMDyCNi0PWIyQ
G5RBRPyoWvgWo75i8cdNUmvZzczymv9YUKvLaBCCnMGtDkDbyuXAiDTLQcIoQ3Io
QbGUPvF+Ya/f9N/5489hCSny6ckH+WP8cHQJh3C9PkMujzD1Bwx2ZuuvY9cldbU9
pq1x363pzRQ6C99n7FJMi9HQMfOjg/7pL8glJVzzGL9aCQWhPgNedZ170x8YQJMp
3w+42LvQ9rJM6CNNDonmtajnbWSPLhzc9j/iaqWx011yJJz1/IaF9GjGLP7z8ZDA
DDePpjvRX8CkIn4Fa2bHVtsQhU+1WMboG305UfIkF7dRlNzRGy2nrhpS89VqS3ks
awIDAQAB
-----END PUBLIC KEY-----`;

async function initApp() {
    const submitResult = document.getElementById('submitResult') as HTMLPreElement;
    const searchResult = document.getElementById('searchResult') as HTMLPreElement;

    try {
        console.log("Using Embedded Public Key...");

        // Initialize Bridge
        const bridge = new UpPassBridge(PUBLIC_KEY_PEM);

        // 1. Handle Submit
        const submitForm = document.getElementById('submitForm') as HTMLFormElement;
        submitForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            submitResult.textContent = 'Processing...';

            try {
                const formData = new FormData(submitForm);
                const nid = formData.get('nid') as string;

                console.log(`Encrypting NID: ${nid}`);
                const payload = await bridge.encrypt(nid); a

                console.log("Submitting payload...", payload);
                const res = await fetch(`${BACKEND_URL}/submit-user-profile`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const data = await res.json();
                submitResult.textContent = JSON.stringify(data, null, 2);
            } catch (err: any) {
                console.error(err);
                submitResult.textContent = `Error: ${err.message}`;
            }
        });

        // 2. Handle Search
        const searchForm = document.getElementById('searchForm') as HTMLFormElement;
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

    } catch (err: any) {
        console.error("Initialization failed:", err);
        submitResult.textContent = `Initialization Error: ${err.message}. Is Backend running?`;
    }
}

initApp();
