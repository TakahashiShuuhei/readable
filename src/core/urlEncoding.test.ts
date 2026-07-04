import { describe, expect, it } from 'vitest';
import { decodeUrlEncoding } from './urlEncoding';

describe('decodeUrlEncoding', () => {
  it('decodes percent-encoded text', () => {
    const result = decodeUrlEncoding('hello%20world%21');
    expect(result.output).toBe('hello world!');
    expect(result.failed).toBe(false);
  });

  it('decodes percent-encoded UTF-8', () => {
    const result = decodeUrlEncoding('caf%C3%A9');
    expect(result.output).toBe('café');
  });

  it('passes through text with no percent-encoding unchanged', () => {
    const result = decodeUrlEncoding('plain text');
    expect(result.output).toBe('plain text');
    expect(result.failed).toBe(false);
  });

  it('flags malformed percent-encoding', () => {
    const result = decodeUrlEncoding('bad%zzencoding');
    expect(result.failed).toBe(true);
    expect(result.output).toBe('bad%zzencoding');
  });
});
