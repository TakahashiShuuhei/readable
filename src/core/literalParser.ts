/**
 * Parses a single value written in a lenient grammar that is a superset of:
 *  - JSON
 *  - Python dict/list/tuple literals (single-quoted strings, None/True/False)
 *  - Ruby hash literals ({k: v}, {:k => v}, {"k" => v}, nil/true/false)
 *
 * Rather than trying three separate grammars in turn, one lenient grammar covers all
 * three since they only differ in quoting, key syntax, and keyword spelling.
 */

export type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

export interface LiteralParseResult {
  ok: boolean;
  value?: JsonValue;
  error?: string;
}

class ParseError extends Error {}

const IDENTIFIER_RE = /[A-Za-z0-9_]/;
const KEYWORDS: Record<string, JsonValue> = {
  true: true,
  false: false,
  none: null,
  null: null,
  nil: null,
};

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

class Parser {
  pos = 0;
  constructor(private readonly text: string) {}

  atEnd(): boolean {
    return this.pos >= this.text.length;
  }

  peek(): string | undefined {
    return this.text[this.pos];
  }

  skipWhitespace(): void {
    while (!this.atEnd() && /\s/.test(this.peek() as string)) {
      this.pos++;
    }
  }

  expect(ch: string): void {
    if (this.peek() !== ch) {
      throw new ParseError(`Expected '${ch}' at position ${this.pos}`);
    }
    this.pos++;
  }

  parseValue(): JsonValue {
    this.skipWhitespace();
    if (this.atEnd()) {
      throw new ParseError('Unexpected end of input');
    }
    const ch = this.peek() as string;
    if (ch === '{') {return this.parseObject();}
    if (ch === '[') {return this.parseSequence('[', ']');}
    if (ch === '(') {return this.parseSequence('(', ')');}
    if (ch === '"' || ch === "'") {return this.parseString();}
    if (ch === ':') {return this.parseSymbolValue();}
    if (ch === '-' || /[0-9]/.test(ch)) {return this.parseNumber();}
    return this.parseKeyword();
  }

  parseObject(): { [key: string]: JsonValue } {
    this.expect('{');
    const result: { [key: string]: JsonValue } = {};
    this.skipWhitespace();
    if (this.peek() === '}') {
      this.pos++;
      return result;
    }
    for (;;) {
      this.skipWhitespace();
      const key = this.parseKey();
      this.skipWhitespace();
      if (this.text.startsWith('=>', this.pos)) {
        this.pos += 2;
      } else {
        this.expect(':');
      }
      result[key] = this.parseValue();
      this.skipWhitespace();
      if (this.peek() === ',') {
        this.pos++;
        this.skipWhitespace();
        if (this.peek() === '}') {
          this.pos++;
          return result;
        }
        continue;
      }
      this.expect('}');
      return result;
    }
  }

  parseKey(): string {
    this.skipWhitespace();
    const ch = this.peek();
    if (ch === '"' || ch === "'") {
      return this.parseString();
    }
    if (ch === ':') {
      this.pos++;
    }
    return this.parseIdentifier();
  }

  parseIdentifier(): string {
    const start = this.pos;
    while (!this.atEnd() && IDENTIFIER_RE.test(this.peek() as string)) {
      this.pos++;
    }
    if (this.pos === start) {
      throw new ParseError(`Expected identifier at position ${this.pos}`);
    }
    return this.text.slice(start, this.pos);
  }

  parseSequence(open: string, close: string): JsonValue[] {
    this.expect(open);
    const result: JsonValue[] = [];
    this.skipWhitespace();
    if (this.peek() === close) {
      this.pos++;
      return result;
    }
    for (;;) {
      result.push(this.parseValue());
      this.skipWhitespace();
      if (this.peek() === ',') {
        this.pos++;
        this.skipWhitespace();
        if (this.peek() === close) {
          this.pos++;
          return result;
        }
        continue;
      }
      this.expect(close);
      return result;
    }
  }

  parseString(): string {
    const quote = this.peek() as string;
    this.pos++;
    let result = '';
    while (!this.atEnd() && this.peek() !== quote) {
      if (this.peek() === '\\') {
        result += this.readEscape();
        continue;
      }
      result += this.peek();
      this.pos++;
    }
    if (this.atEnd()) {
      throw new ParseError('Unterminated string literal');
    }
    this.pos++; // closing quote
    return result;
  }

  /** Assumes the current character is the backslash starting the escape. */
  readEscape(): string {
    this.pos++; // consume backslash
    if (this.atEnd()) {
      throw new ParseError('Unterminated string escape');
    }
    const ch = this.text[this.pos];
    if (ch in SIMPLE_ESCAPES) {
      this.pos++;
      return SIMPLE_ESCAPES[ch];
    }
    if (ch === 'u') {
      const hex = this.text.slice(this.pos + 1, this.pos + 5);
      if (/^[0-9a-fA-F]{4}$/.test(hex)) {
        this.pos += 5;
        return String.fromCharCode(parseInt(hex, 16));
      }
      throw new ParseError(`Invalid unicode escape at position ${this.pos}`);
    }
    if (ch === 'x') {
      const hex = this.text.slice(this.pos + 1, this.pos + 3);
      if (/^[0-9a-fA-F]{2}$/.test(hex)) {
        this.pos += 3;
        return String.fromCharCode(parseInt(hex, 16));
      }
      throw new ParseError(`Invalid hex escape at position ${this.pos}`);
    }
    // Unknown escape: keep the character literally, drop the backslash.
    this.pos++;
    return ch;
  }

  /** Ruby-style bare symbol used as a value, e.g. `:ok` (not followed by `=>`). */
  parseSymbolValue(): string {
    this.expect(':');
    return this.parseIdentifier();
  }

  parseNumber(): number {
    const start = this.pos;
    if (this.peek() === '-') {this.pos++;}
    if (this.atEnd() || !/[0-9]/.test(this.peek() as string)) {
      throw new ParseError(`Invalid number at position ${start}`);
    }
    while (!this.atEnd() && /[0-9]/.test(this.peek() as string)) {this.pos++;}
    if (this.peek() === '.') {
      this.pos++;
      while (!this.atEnd() && /[0-9]/.test(this.peek() as string)) {this.pos++;}
    }
    if (this.peek() === 'e' || this.peek() === 'E') {
      this.pos++;
      if (this.peek() === '+' || this.peek() === '-') {this.pos++;}
      while (!this.atEnd() && /[0-9]/.test(this.peek() as string)) {this.pos++;}
    }
    return Number(this.text.slice(start, this.pos));
  }

  parseKeyword(): JsonValue {
    const match = /^[A-Za-z_][A-Za-z0-9_]*/.exec(this.text.slice(this.pos));
    if (!match) {
      throw new ParseError(`Unexpected character at position ${this.pos}`);
    }
    const word = match[0];
    const lower = word.toLowerCase();
    if (!(lower in KEYWORDS)) {
      throw new ParseError(`Unrecognized keyword '${word}' at position ${this.pos}`);
    }
    this.pos += word.length;
    return KEYWORDS[lower];
  }
}

export function parseLenientLiteral(input: string): LiteralParseResult {
  const parser = new Parser(input);
  try {
    const value = parser.parseValue();
    parser.skipWhitespace();
    if (!parser.atEnd()) {
      throw new ParseError(`Unexpected trailing characters at position ${parser.pos}`);
    }
    return { ok: true, value };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
}
