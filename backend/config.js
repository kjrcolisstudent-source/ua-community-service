import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Ensure a consistent 256-bit encryption key (32 bytes)
// In production, this is loaded from process.env.AES_MASTER_KEY
const defaultMasterKey = '3a7d9f1c6e4b2a8d5f0e9c8b7a6d5e4f3a2b1c0d9e8f7a6b5c4d3e2f1a0b9c8d';
const AES_MASTER_KEY = process.env.AES_MASTER_KEY || defaultMasterKey;

// Ensure 32 bytes buffer
export const MASTER_KEY_BUFFER = Buffer.from(AES_MASTER_KEY, 'hex').length === 32
  ? Buffer.from(AES_MASTER_KEY, 'hex')
  : crypto.createHash('sha256').update(AES_MASTER_KEY).digest();

export const CONFIG = {
  PORT: process.env.PORT || 5000,
  JWT_SECRET: process.env.JWT_SECRET || 'ua-assumption-volunteer-management-secure-jwt-secret-2026',
  JWT_EXPIRES_IN: '24h',
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || '',
  GOOGLE_ALLOWED_DOMAIN: process.env.GOOGLE_ALLOWED_DOMAIN || 'ua.edu.ph',
  DB_PATH: process.env.UA_DATA_DIR
    ? path.join(process.env.UA_DATA_DIR, 'ua_volunteer.db')
    : path.join(__dirname, '../data/ua_volunteer.db'),
  AES_KEY_INFO: {
    algorithm: 'aes-256-gcm',
    keyLengthBits: 256,
    nonceLengthBytes: 12,
    authTagLengthBytes: 16
  },
  UNIVERSITY: {
    name: 'University of the Assumption',
    location: 'City of San Fernando, Pampanga, Philippines',
    motto: 'Virtus, Scientia, Comitas',
    office: 'Community Extension and Volunteer Services Office (CEVSO)',
    primaryColor: '#0B2545',
    goldColor: '#F59E0B'
  }
};
