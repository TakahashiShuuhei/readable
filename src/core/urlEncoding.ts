import type { DecodeSectionResult } from './types';

export function decodeUrlEncoding(input: string): DecodeSectionResult {
  const label = 'URL decode';
  try {
    return { label, output: decodeURIComponent(input), failed: false };
  } catch {
    return { label, output: input, failed: true, note: 'Malformed percent-encoding' };
  }
}
