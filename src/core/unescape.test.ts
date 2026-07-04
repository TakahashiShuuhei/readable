import { describe, expect, it } from 'vitest';
import { unescapeBackslashes } from './unescape';

describe('unescapeBackslashes', () => {
  it('decodes common escape sequences', () => {
    const result = unescapeBackslashes('line1\\nline2\\ttabbed');
    expect(result.output).toBe('line1\nline2\ttabbed');
    expect(result.failed).toBe(false);
  });

  it('decodes \\uXXXX unicode escapes', () => {
    const result = unescapeBackslashes('caf\\u00e9');
    expect(result.output).toBe('café');
  });

  it('decodes surrogate pair \\uXXXX escapes (emoji)', () => {
    const result = unescapeBackslashes('\\ud83d\\ude00');
    expect(result.output).toBe('😀');
  });

  it('decodes \\xXX hex escapes', () => {
    const result = unescapeBackslashes('\\x41\\x42');
    expect(result.output).toBe('AB');
  });

  it('decodes escaped quotes and backslashes', () => {
    const result = unescapeBackslashes('say \\"hi\\" then \\\\ backslash');
    expect(result.output).toBe('say "hi" then \\ backslash');
  });

  it('leaves malformed \\u escapes untouched', () => {
    const result = unescapeBackslashes('\\uZZZZ');
    expect(result.output).toBe('\\uZZZZ');
  });

  it('leaves unknown escapes untouched', () => {
    const result = unescapeBackslashes('C:\\dev\\project');
    expect(result.output).toBe('C:\\dev\\project');
  });

  it('flags when no escapes were found, but still succeeds', () => {
    const result = unescapeBackslashes('plain text');
    expect(result.failed).toBe(false);
    expect(result.note).toMatch(/no recognized escape/i);
  });

  it('handles a trailing lone backslash', () => {
    const result = unescapeBackslashes('trailing\\');
    expect(result.output).toBe('trailing\\');
  });
});
