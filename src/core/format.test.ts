import { describe, expect, it } from 'vitest';
import { formatLiteral } from './format';

describe('formatLiteral', () => {
  it('pretty-prints valid JSON with 2-space indentation', () => {
    const result = formatLiteral('{"a":1,"b":[1,2]}');
    expect(result.ok).toBe(true);
    expect(result.value).toBe('{\n  "a": 1,\n  "b": [\n    1,\n    2\n  ]\n}');
  });

  it('pretty-prints a Python dict literal as JSON', () => {
    const result = formatLiteral("{'a': 1, 'b': None}");
    expect(result.ok).toBe(true);
    expect(result.value).toBe('{\n  "a": 1,\n  "b": null\n}');
  });

  it('pretty-prints a Ruby hash literal as JSON', () => {
    const result = formatLiteral('{a: 1, b: nil}');
    expect(result.ok).toBe(true);
    expect(result.value).toBe('{\n  "a": 1,\n  "b": null\n}');
  });

  it('returns an error and no value when nothing parses', () => {
    const result = formatLiteral('just a log message');
    expect(result.ok).toBe(false);
    expect(result.value).toBeUndefined();
    expect(result.error).toBeTruthy();
  });
});
