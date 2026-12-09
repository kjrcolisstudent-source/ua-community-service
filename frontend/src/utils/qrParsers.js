/**
 * Extracts a UA Certificate serial ID (e.g. UA-CERT-2026-3078EC5F) from:
 * - raw certificate serial ID
 * - verification URL (?verify=UA-CERT-... or /verify-certificate/UA-CERT-...)
 * - legacy JSON QR payload ({ system: 'UA-VERIFY', certId: '...' })
 */
export function extractCertificateIdFromQR(rawInput) {
  const text = String(rawInput || '').trim();
  if (!text) return null;

  const directMatch = text.match(/^(UA-CERT-[A-Z0-9-]+)$/i);
  if (directMatch) {
    return directMatch[1].toUpperCase();
  }

  try {
    const parsedUrl = new URL(text);
    const paramId = parsedUrl.searchParams.get('verify');
    if (paramId && /^UA-CERT-[A-Z0-9-]+$/i.test(paramId.trim())) {
      return paramId.trim().toUpperCase();
    }
    const pathMatch = parsedUrl.pathname.match(/\/verify-certificate\/(UA-CERT-[A-Z0-9-]+)/i);
    if (pathMatch) {
      return pathMatch[1].toUpperCase();
    }
  } catch {
    // Not a full URL
  }

  try {
    const parsedJson = JSON.parse(text);
    if (parsedJson && parsedJson.certId && /^UA-CERT-[A-Z0-9-]+$/i.test(String(parsedJson.certId).trim())) {
      return String(parsedJson.certId).trim().toUpperCase();
    }
  } catch {
    // Not JSON
  }

  return null;
}
