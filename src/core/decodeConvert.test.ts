import { describe, expect, it } from 'vitest';
import { runAllDecodeConversions } from './decodeConvert';

describe('runAllDecodeConversions', () => {
  it('always returns exactly one result per conversion, regardless of success', () => {
    const results = runAllDecodeConversions('just plain text');
    expect(results).toHaveLength(3);
    expect(results.map((r) => r.label)).toEqual([
      'Unescape (\\n, \\uXXXX, ...)',
      'Base64 decode',
      'URL decode',
    ]);
  });

  it('runs every conversion independently against the same input', () => {
    const results = runAllDecodeConversions('hello%20world');
    const urlResult = results.find((r) => r.label === 'URL decode');
    expect(urlResult?.output).toBe('hello world');
    expect(urlResult?.failed).toBe(false);
  });
});
