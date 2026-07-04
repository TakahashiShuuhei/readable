import { describe, expect, it } from 'vitest';
import { decodeBase64 } from './base64';

describe('decodeBase64', () => {
  it('decodes standard base64', () => {
    const result = decodeBase64('SGVsbG8sIHdvcmxkIQ==');
    expect(result.output).toBe('Hello, world!');
    expect(result.failed).toBe(false);
  });

  it('decodes base64 without padding', () => {
    const result = decodeBase64('SGVsbG8');
    expect(result.output).toBe('Hello');
    expect(result.failed).toBe(false);
  });

  it('decodes URL-safe base64 (- and _)', () => {
    // "??>>" base64url-encoded
    const encoded = Buffer.from('??>>').toString('base64url');
    const result = decodeBase64(encoded);
    expect(result.output).toBe('??>>');
    expect(result.failed).toBe(false);
  });

  it('flags plain text that is not base64', () => {
    const result = decodeBase64('not base64 at all!!');
    expect(result.failed).toBe(true);
  });

  it('flags a short alphabetic word as not valid base64', () => {
    const result = decodeBase64('hello');
    expect(result.failed).toBe(true);
  });

  it('flags decoded binary data as not valid UTF-8', () => {
    const binary = Buffer.from([0xff, 0xfe, 0xfd, 0xfc]).toString('base64');
    const result = decodeBase64(binary);
    expect(result.failed).toBe(true);
    expect(result.note).toMatch(/binary/i);
  });
});
