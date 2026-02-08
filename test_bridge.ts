import { HybridEncryptionClient } from './src/HybridEncryption';
import * as crypto from 'crypto';
import * as fs from 'fs';

// 1. Generate RSA Keypair (Simulating Server)
const { publicKey, privateKey } = crypto.generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: {
        type: 'spki',
        format: 'pem'
    },
    privateKeyEncoding: {
        type: 'pkcs8',
        format: 'pem'
    }
});

console.log("Generated Server Keys.");
// Write private key to file for Backend usage
try {
    fs.mkdirSync('../backend/certs', { recursive: true });
} catch (e) { }
fs.writeFileSync('../backend/certs/private_key.pem', privateKey);
console.log("Saved private_key.pem to backend/certs/");

// 2. Client Side Encryption
async function testClient() {
    console.log("Initializing Bridge with Public Key...");
    const bridge = new HybridEncryptionClient(publicKey);

    const nationalId = "1234567890123";
    console.log(`Encrypting payload: ${nationalId}`);

    const payload = await bridge.encrypt(nationalId);
    console.log("Encryption Result:");
    console.log(JSON.stringify(payload, null, 2));

    // Save payload for backend verification
    fs.writeFileSync('../backend/payload.json', JSON.stringify(payload));
}

testClient().catch(console.error);
