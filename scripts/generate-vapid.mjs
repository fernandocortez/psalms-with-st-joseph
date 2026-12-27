import { generateKeyPairSync } from 'node:crypto';

// Generate ECDSA P-256 keypair and export raw uncompressed public key (65 bytes)
// and raw private key scalar (32 bytes) as base64url strings for Web Push VAPID.
const { publicKey, privateKey } = generateKeyPairSync('ec', {
  namedCurve: 'prime256v1',
});

const pubJwk = publicKey.export({ format: 'jwk' });
const privJwk = privateKey.export({ format: 'jwk' });

const x = Buffer.from(pubJwk.x, 'base64url');
const y = Buffer.from(pubJwk.y, 'base64url');
const uncompressedPublicKey = Buffer.concat([Buffer.from([0x04]), x, y]).toString('base64url');
const rawPrivateKey = privJwk.d;

console.log('Add these to .dev.vars for local dev, and set them via `wrangler secret put` for production:\n');
console.log(`VAPID_PUBLIC_KEY=${uncompressedPublicKey}`);
console.log(`VAPID_PRIVATE_KEY=${rawPrivateKey}`);
console.log('VAPID_SUBJECT=mailto:your-email@example.com');
