import crypto from 'crypto';
import { MASTER_KEY_BUFFER, CONFIG } from '../config.js';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits recommended for GCM
const AUTH_TAG_LENGTH = 16; // 128 bits

/**
 * Encrypts plaintext using AES-256-GCM with a fresh 12-byte random IV.
 * @param {string} plaintext - The data to encrypt
 * @param {Buffer} [key] - Optional 32-byte key buffer, defaults to server MASTER_KEY_BUFFER
 * @returns {object} { iv, authTag, ciphertext, serialized }
 */
export function encrypt(plaintext, key = MASTER_KEY_BUFFER) {
  if (typeof plaintext !== 'string') {
    plaintext = JSON.stringify(plaintext);
  }

  // 12-byte fresh cryptographic nonce
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH
  });

  let encrypted = cipher.update(plaintext, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  const authTag = cipher.getAuthTag();

  const ivHex = iv.toString('hex');
  const tagHex = authTag.toString('hex');

  // Serialized bundle format: iv:tag:ciphertext
  const serialized = `${ivHex}:${tagHex}:${encrypted}`;

  return {
    iv: ivHex,
    authTag: tagHex,
    ciphertext: encrypted,
    serialized
  };
}

/**
 * Decrypts an AES-256-GCM serialized bundle (iv:authTag:ciphertext)
 * Verifies authenticity before returning decrypted text.
 * @param {string} bundle - 'ivHex:tagHex:cipherHex'
 * @param {Buffer} [key] - Optional 32-byte key buffer
 * @returns {string} Plaintext
 */
export function decrypt(bundle, key = MASTER_KEY_BUFFER) {
  if (!bundle || typeof bundle !== 'string') {
    throw new Error('Invalid encrypted data format: bundle must be a non-empty string');
  }

  const parts = bundle.split(':');
  if (parts.length !== 3) {
    throw new Error('Corrupted ciphertext: expected format iv:authTag:ciphertext');
  }

  const [ivHex, tagHex, cipherHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(tagHex, 'hex');
  const ciphertext = Buffer.from(cipherHex, 'hex');

  if (iv.length !== IV_LENGTH) {
    throw new Error(`Security Exception: Invalid IV length (${iv.length} bytes, expected ${IV_LENGTH})`);
  }

  if (authTag.length !== AUTH_TAG_LENGTH) {
    throw new Error(`Security Exception: Invalid Auth Tag length (${authTag.length} bytes, expected ${AUTH_TAG_LENGTH})`);
  }

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH
  });
  decipher.setAuthTag(authTag);

  try {
    let decrypted = decipher.update(ciphertext, undefined, 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  } catch (err) {
    throw new Error('Integrity Verification Failed: Ciphertext has been tampered with or key is invalid');
  }
}

/**
 * Field-level encryption for sensitive student PII (e.g. mobile number)
 */
export function encryptSensitiveField(val) {
  if (!val) return null;
  const { serialized } = encrypt(String(val));
  return serialized;
}

/**
 * Field-level decryption for sensitive student PII
 */
export function decryptSensitiveField(bundle) {
  if (!bundle) return null;
  try {
    return decrypt(bundle);
  } catch (e) {
    console.error('Failed to decrypt field:', e.message);
    return '[ENCRYPTED DATA UNVERIFIED]';
  }
}

/**
 * Generates an AES-256-GCM encrypted QR payload
 * Includes unique token, student ID, activity ID, and expiration timestamp
 */
export function generateEncryptedQRPayload(data) {
  const payloadJson = JSON.stringify({
    tokenId: data.tokenId,
    studentId: data.studentId,
    activityId: data.activityId,
    issuedAt: Date.now(),
    expiresAt: data.expiresAt || (Date.now() + 1000 * 60 * 60 * 24), // default 24h
    nonce: crypto.randomBytes(8).toString('hex')
  });

  const { serialized, iv, authTag } = encrypt(payloadJson);
  return {
    encryptedPayload: serialized,
    ivHex: iv,
    authTagHex: authTag
  };
}

/**
 * Decrypts and validates an encrypted QR payload
 */
export function verifyAndDecryptQRPayload(serializedBundle) {
  const decryptedJson = decrypt(serializedBundle);
  const data = JSON.parse(decryptedJson);

  if (data.expiresAt && Date.now() > data.expiresAt) {
    throw new Error(`QR Token Expired: Token expired at ${new Date(data.expiresAt).toLocaleTimeString()}`);
  }

  return data;
}

/**
 * Cryptographically random token generator
 */
export function generateRandomToken(bytes = 24) {
  return crypto.randomBytes(bytes).toString('hex');
}

/**
 * Hash generation for certificate tamper proofing
 */
export function generateCertificateHash(certData) {
  const payload = `${certData.certificateId}|${certData.studentId}|${certData.activityId}|${certData.hours}|${certData.issueDate}`;
  return crypto.createHmac('sha256', MASTER_KEY_BUFFER).update(payload).digest('hex');
}
