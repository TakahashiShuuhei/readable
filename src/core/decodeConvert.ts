import type { DecodeSectionResult } from './types';
import { unescapeBackslashes } from './unescape';
import { decodeBase64 } from './base64';
import { decodeUrlEncoding } from './urlEncoding';

/** Runs every supported decode conversion against the input and always returns one result per conversion. */
export function runAllDecodeConversions(input: string): DecodeSectionResult[] {
  return [unescapeBackslashes(input), decodeBase64(input), decodeUrlEncoding(input)];
}
