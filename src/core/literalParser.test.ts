import { describe, expect, it } from 'vitest';
import { parseLenientLiteral } from './literalParser';

describe('parseLenientLiteral', () => {
  it('parses plain JSON', () => {
    const result = parseLenientLiteral('{"a": 1, "b": [1, 2, 3], "c": null, "d": true}');
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ a: 1, b: [1, 2, 3], c: null, d: true });
  });

  it('parses nested JSON objects and arrays', () => {
    const result = parseLenientLiteral('{"a": {"b": [1, {"c": 2}]}}');
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ a: { b: [1, { c: 2 }] } });
  });

  it('parses a Python dict literal with single quotes and keywords', () => {
    const result = parseLenientLiteral("{'name': 'Alice', 'age': 30, 'active': True, 'note': None}");
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ name: 'Alice', age: 30, active: true, note: null });
  });

  it('parses a Python list and tuple', () => {
    expect(parseLenientLiteral("['a', 'b', 1]").value).toEqual(['a', 'b', 1]);
    expect(parseLenientLiteral("('a', 'b', 1)").value).toEqual(['a', 'b', 1]);
  });

  it('parses a Ruby hash with symbol-shorthand keys', () => {
    const result = parseLenientLiteral('{name: "Bob", age: 42, active: true, note: nil}');
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ name: 'Bob', age: 42, active: true, note: null });
  });

  it('parses a Ruby hash with hash-rocket syntax and symbol keys', () => {
    const result = parseLenientLiteral('{:name => "Bob", "age" => 42}');
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ name: 'Bob', age: 42 });
  });

  it('parses a bare Ruby symbol value as a string', () => {
    const result = parseLenientLiteral('{status: :ok}');
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ status: 'ok' });
  });

  it('parses negative and floating point numbers', () => {
    expect(parseLenientLiteral('-3.5').value).toBe(-3.5);
    expect(parseLenientLiteral('1.5e10').value).toBe(1.5e10);
  });

  it('parses escape sequences inside string literals', () => {
    const result = parseLenientLiteral('{"msg": "line1\\nline2 \\u00e9"}');
    expect(result.value).toEqual({ msg: 'line1\nline2 é' });
  });

  it('allows trailing commas', () => {
    const result = parseLenientLiteral('{"a": 1, "b": 2,}');
    expect(result.ok).toBe(true);
    expect(result.value).toEqual({ a: 1, b: 2 });
  });

  it('rejects unparsable input', () => {
    const result = parseLenientLiteral('this is just a log line, not data');
    expect(result.ok).toBe(false);
    expect(result.error).toBeTruthy();
  });

  it('rejects input with trailing garbage after a valid value', () => {
    const result = parseLenientLiteral('{"a": 1} extra');
    expect(result.ok).toBe(false);
  });

  it('rejects an unterminated string', () => {
    const result = parseLenientLiteral('{"a": "unterminated}');
    expect(result.ok).toBe(false);
  });
});
