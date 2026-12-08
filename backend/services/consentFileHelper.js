import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const DEFAULT_PARENT_CONSENT_FILENAME = 'UA-Parent-Consent-Slip.pdf';
export const ACTIVITY_CONSENT_MIMES = ['application/pdf'];
export const STUDENT_CONSENT_MIMES = [
  'application/pdf',
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
];

export function getDefaultParentConsentPath() {
  return path.resolve(__dirname, '../assets/parent-consent-template.pdf');
}

export function sanitizeFilename(filename, fallback = DEFAULT_PARENT_CONSENT_FILENAME) {
  const base = path.basename(String(filename || fallback)).replace(/["\r\n\\]/g, '_').trim();
  return base || fallback;
}

/**
 * Validates and normalizes a base64 or data-URL uploaded document (PDF / image).
 */
export function parseUploadedConsentFile(
  rawData,
  filename,
  { allowedMimes = STUDENT_CONSENT_MIMES, maxBytes = 5 * 1024 * 1024, defaultMime = 'application/pdf' } = {}
) {
  if (!rawData || typeof rawData !== 'string') {
    throw new Error('Uploaded file data is empty or invalid.');
  }

  let mime = defaultMime;
  let base64Body = rawData.trim();

  const dataUrlMatch = base64Body.match(/^data:([^;]+);base64,(.+)$/s);
  if (dataUrlMatch) {
    mime = dataUrlMatch[1].toLowerCase().trim();
    base64Body = dataUrlMatch[2].replace(/\s+/g, '');
  } else {
    base64Body = base64Body.replace(/\s+/g, '');
  }

  if (mime === 'image/jpg') {
    mime = 'image/jpeg';
  }

  if (!allowedMimes.includes(mime)) {
    throw new Error(`Unsupported file type (${mime}). Allowed types: ${allowedMimes.join(', ')}`);
  }

  const buffer = Buffer.from(base64Body, 'base64');
  if (!buffer.length) {
    throw new Error('Uploaded file decoded to 0 bytes.');
  }

  if (buffer.length > maxBytes) {
    const maxMb = (maxBytes / (1024 * 1024)).toFixed(1);
    throw new Error(`Uploaded file exceeds the ${maxMb} MB size limit.`);
  }

  if (mime === 'application/pdf' && buffer.subarray(0, 4).toString('ascii') !== '%PDF') {
    throw new Error('Uploaded PDF file is invalid or corrupted (missing PDF header).');
  }

  return {
    base64Data: buffer.toString('base64'),
    mime,
    filename: sanitizeFilename(filename, mime === 'application/pdf' ? 'parent-consent.pdf' : 'parent-consent'),
    sizeBytes: buffer.length
  };
}

export function sendBinaryDocument(res, buffer, { mime = 'application/pdf', filename = DEFAULT_PARENT_CONSENT_FILENAME, download = false } = {}) {
  const safeName = sanitizeFilename(filename);
  const disposition = download ? 'attachment' : 'inline';
  res.setHeader('Content-Type', mime);
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeName}"`);
  res.setHeader('Cache-Control', 'no-store');
  res.send(buffer);
}

export function loadDefaultConsentBuffer() {
  const filePath = getDefaultParentConsentPath();
  if (!fs.existsSync(filePath)) {
    throw new Error('Default UA Parent Consent Slip template PDF is missing on the server.');
  }
  return fs.readFileSync(filePath);
}
