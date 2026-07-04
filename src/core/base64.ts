import type { DecodeSectionResult } from './types';

const BASE64_BODY_RE = /^[A-Za-z0-9+/_-]+$/;

export function decodeBase64(input: string): DecodeSectionResult {
  const label = 'Base64 decode';
  const trimmed = input.trim();
  const body = trimmed.replace(/=+$/, '');

  if (body.length === 0 || !BASE64_BODY_RE.test(body)) {
    return { label, output: input, failed: true, note: 'Not a valid base64 string' };
  }

  const standardBody = body.replace(/-/g, '+').replace(/_/g, '/');
  const padded = standardBody + '='.repeat((4 - (standardBody.length % 4)) % 4);
  const buffer = Buffer.from(padded, 'base64');

  // Re-encode to rule out strings that merely happen to use base64-alphabet characters.
  if (buffer.toString('base64').replace(/=+$/, '') !== standardBody) {
    return { label, output: input, failed: true, note: 'Not a valid base64 string' };
  }

  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    return { label, output: text, failed: false };
  } catch {
    return {
      label,
      output: buffer.toString('latin1'),
      failed: true,
      note: 'Decoded bytes are not valid UTF-8 (binary data)',
    };
  }
}
