import { parseLenientLiteral } from './literalParser';

export interface FormatResult {
  ok: boolean;
  value?: string;
  error?: string;
}

/** Parses the input as JSON / a Python dict-or-list literal / a Ruby hash literal, and pretty-prints it. */
export function formatLiteral(input: string): FormatResult {
  const parsed = parseLenientLiteral(input);
  if (!parsed.ok) {
    return {
      ok: false,
      error: `Could not parse selection as JSON, a Python literal, or a Ruby hash: ${parsed.error}`,
    };
  }
  return { ok: true, value: JSON.stringify(parsed.value, null, 2) };
}
