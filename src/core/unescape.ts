import type { DecodeSectionResult } from './types';

const SIMPLE_ESCAPES: Record<string, string> = {
  n: '\n',
  t: '\t',
  r: '\r',
  b: '\b',
  f: '\f',
  v: '\v',
  '0': '\0',
  '\\': '\\',
  "'": "'",
  '"': '"',
  '/': '/',
};

/** Decodes a `\uXXXX` or `\xXX` escape starting right after the backslash. Returns null if malformed. */
function readHexEscape(input: string, pos: number, digits: number): { char: string; length: number } | null {
  const hex = input.slice(pos + 1, pos + 1 + digits);
  if (hex.length !== digits || !/^[0-9a-fA-F]+$/.test(hex)) {
    return null;
  }
  return { char: String.fromCharCode(parseInt(hex, 16)), length: 1 + digits };
}

export function unescapeBackslashes(input: string): DecodeSectionResult {
  const label = 'Unescape (\\n, \\uXXXX, ...)';
  let result = '';
  let sawEscape = false;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (ch !== '\\' || i === input.length - 1) {
      result += ch;
      continue;
    }

    const next = input[i + 1];
    if (next in SIMPLE_ESCAPES) {
      result += SIMPLE_ESCAPES[next];
      sawEscape = true;
      i += 1;
      continue;
    }
    if (next === 'u') {
      const escape = readHexEscape(input, i + 1, 4);
      if (escape) {
        result += escape.char;
        sawEscape = true;
        i += escape.length;
        continue;
      }
    }
    if (next === 'x') {
      const escape = readHexEscape(input, i + 1, 2);
      if (escape) {
        result += escape.char;
        sawEscape = true;
        i += escape.length;
        continue;
      }
    }

    // Unknown or malformed escape: keep the backslash as-is rather than guessing.
    result += ch;
  }

  return {
    label,
    output: result,
    failed: false,
    note: sawEscape ? undefined : 'No recognized escape sequences found; output is unchanged',
  };
}
