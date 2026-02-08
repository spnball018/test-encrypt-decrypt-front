export interface EncryptedPayload {
    national_id: string; // Base64 (Renamed from encrypted_data to match backend)
    encrypted_key: string;  // Base64
    iv: string;            // Base64
}

export class HybridEncryptionClient {
    private serverPublicKey: CryptoKey | null = null;
    private readyPromise: Promise<void>;

    constructor(pemPublicKey: string) {
        this.readyPromise = this.importKey(pemPublicKey);
    }

    private async importKey(pem: string) {
        // Basic PEM parsing (remove header/footer/newlines)
        const pemContents = pem.replace(/-----(BEGIN|END) PUBLIC KEY-----/g, "").replace(/\s/g, "");

        let binaryDer: Uint8Array;
        if (typeof atob !== 'undefined') {
            const binaryDerString = atob(pemContents);
            binaryDer = new Uint8Array(binaryDerString.length);
            for (let i = 0; i < binaryDerString.length; i++) {
                binaryDer[i] = binaryDerString.charCodeAt(i);
            }
        } else {
            binaryDer = new Uint8Array(Buffer.from(pemContents, 'base64'));
        }

        const crypto = globalThis.crypto || (await import("node:crypto")).webcrypto;

        // @ts-ignore
        this.serverPublicKey = await crypto.subtle.importKey(
            "spki",
            binaryDer.buffer as ArrayBuffer,
            {
                name: "RSA-OAEP",
                hash: "SHA-256",
            },
            true,
            ["encrypt"]
        );
    }

    async encrypt(nationalId: string): Promise<EncryptedPayload> {
        await this.readyPromise;
        if (!this.serverPublicKey) {
            throw new Error("Public Key initialization failed");
        }

        const crypto = globalThis.crypto || (await import("node:crypto")).webcrypto;

        // 1. Generate Transient AES-GCM Key (256-bit)
        // @ts-ignore - TS might complain about webcrypto types compatibility
        const symmetricKey = await crypto.subtle.generateKey(
            {
                name: "AES-GCM",
                length: 256,
            },
            true,
            ["encrypt"]
        );

        // 2. Encrypt Data (National ID)
        // @ts-ignore
        const iv = crypto.getRandomValues(new Uint8Array(12));
        const encodedData = new TextEncoder().encode(nationalId);

        // @ts-ignore
        const encryptedDataBuffer = await crypto.subtle.encrypt(
            {
                name: "AES-GCM",
                iv: iv,
            },
            symmetricKey,
            encodedData
        );

        // 3. Encrypt Symmetric Key with Server Public Key
        // @ts-ignore
        const rawSymmetricKey = await crypto.subtle.exportKey("raw", symmetricKey);
        // @ts-ignore
        const encryptedKeyBuffer = await crypto.subtle.encrypt(
            {
                name: "RSA-OAEP",
            },
            this.serverPublicKey,
            rawSymmetricKey
        );

        // 4. Return Payload
        return {
            national_id: this.arrayBufferToBase64(encryptedDataBuffer),
            encrypted_key: this.arrayBufferToBase64(encryptedKeyBuffer),
            iv: this.arrayBufferToBase64(iv.buffer as ArrayBuffer),
        };
    }

    private arrayBufferToBase64(buffer: ArrayBuffer | ArrayBufferLike): string {
        if (typeof Buffer !== "undefined") {
            return Buffer.from(buffer as any).toString("base64");
        }
        let binary = "";
        const bytes = new Uint8Array(buffer as ArrayBuffer);
        const len = bytes.byteLength;
        for (let i = 0; i < len; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    }
}
