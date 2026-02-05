// Incremental-friendly propositional logic parser with detailed error tracking
// Features:
// - Span tracking for every AST node
// - Partial parse results (returns what succeeded + error)
// - Expected token sets for better error messages
// - Recoverable parsing state

import {
  type Prop,
  pVar,
  pNot,
  pAnd,
  pOr,
  pImplies,
  pIff,
  pTrue,
  pFalse
} from '$lib/ast/propositional';

// Span in source text
export interface Span {
  start: number;
  end: number;
}

// AST node with source location
export type SpannedProp = Prop & { span: Span };

// What the parser expected at error position
export type Expected =
  | { kind: 'token'; token: string }
  | { kind: 'category'; name: string };

// Parse error with context
export interface ParseErrorInfo {
  message: string;
  position: number;
  span: Span;
  expected: Expected[];
  found: string | null;
  context: string; // snippet of input around error
}

// Parse result - either success or partial success with error
export type ParseResult =
  | { ok: true; value: SpannedProp; remaining: string; position: number }
  | { ok: false; partial: SpannedProp | null; error: ParseErrorInfo };

// Parser state - can be cached and resumed
export interface ParserState {
  input: string;
  pos: number;
  furthestPos: number;
  furthestExpected: Expected[];
}

function createState(input: string): ParserState {
  return {
    input,
    pos: 0,
    furthestPos: 0,
    furthestExpected: []
  };
}

function span(start: number, end: number): Span {
  return { start, end };
}

function withSpan<T extends Prop>(prop: T, s: Span): T & { span: Span } {
  return { ...prop, span: s };
}

function getContext(input: string, pos: number, radius: number = 20): string {
  const start = Math.max(0, pos - radius);
  const end = Math.min(input.length, pos + radius);
  let ctx = '';
  if (start > 0) ctx += '...';
  ctx += input.slice(start, pos);
  ctx += '⌶'; // cursor marker
  ctx += input.slice(pos, end);
  if (end < input.length) ctx += '...';
  return ctx;
}

function makeError(state: ParserState, message: string): ParseErrorInfo {
  const pos = state.furthestPos;
  return {
    message,
    position: pos,
    span: span(pos, pos + 1),
    expected: state.furthestExpected,
    found: pos < state.input.length ? state.input[pos] : null,
    context: getContext(state.input, pos)
  };
}

function recordExpected(state: ParserState, ...expected: Expected[]): void {
  if (state.pos > state.furthestPos) {
    state.furthestPos = state.pos;
    state.furthestExpected = expected;
  } else if (state.pos === state.furthestPos) {
    // Merge expectations at same position
    for (const e of expected) {
      if (!state.furthestExpected.some(
        x => x.kind === e.kind &&
        (x.kind === 'token' ? x.token === (e as any).token : x.name === (e as any).name)
      )) {
        state.furthestExpected.push(e);
      }
    }
  }
}

function skipWhitespace(state: ParserState): void {
  while (state.pos < state.input.length && /\s/.test(state.input[state.pos])) {
    state.pos++;
  }
}

function matchToken(state: ParserState, token: string): boolean {
  if (state.input.slice(state.pos).startsWith(token)) {
    // For word tokens, check word boundary
    if (/^[a-z]+$/i.test(token)) {
      const nextChar = state.input[state.pos + token.length];
      if (nextChar && /[a-zA-Z0-9_]/.test(nextChar)) {
        return false;
      }
    }
    state.pos += token.length;
    return true;
  }
  return false;
}

function tryMatch(state: ParserState, tokens: string[]): string | null {
  // Sort by length descending
  const sorted = [...tokens].sort((a, b) => b.length - a.length);
  for (const token of sorted) {
    if (matchToken(state, token)) {
      return token;
    }
  }
  recordExpected(state, ...tokens.map(t => ({ kind: 'token' as const, token: t })));
  return null;
}

// Recursive descent parser functions

function parseAtom(state: ParserState): SpannedProp | null {
  skipWhitespace(state);
  const start = state.pos;

  // Parenthesized expression
  if (matchToken(state, '(')) {
    skipWhitespace(state);
    const inner = parseExpr(state);
    if (!inner) return null;
    skipWhitespace(state);
    if (!matchToken(state, ')')) {
      recordExpected(state, { kind: 'token', token: ')' });
      return null;
    }
    return withSpan({ ...inner, span: span(start, state.pos) }, span(start, state.pos));
  }

  // True/False constants
  if (tryMatch(state, ['true', 'T', '⊤', '1'])) {
    return withSpan(pTrue, span(start, state.pos));
  }
  if (tryMatch(state, ['false', 'F', '⊥', '0'])) {
    return withSpan(pFalse, span(start, state.pos));
  }

  // Variable
  const varMatch = state.input.slice(state.pos).match(/^[a-zA-Z][a-zA-Z0-9_]*/);
  if (varMatch) {
    const name = varMatch[0];
    const lower = name.toLowerCase();
    if (['and', 'or', 'not', 'implies', 'iff', 'true', 'false'].includes(lower)) {
      recordExpected(state, { kind: 'category', name: 'variable' });
      return null;
    }
    state.pos += name.length;
    return withSpan(pVar(name), span(start, state.pos));
  }

  recordExpected(state,
    { kind: 'category', name: 'variable' },
    { kind: 'token', token: '(' },
    { kind: 'token', token: 'true' },
    { kind: 'token', token: 'false' }
  );
  return null;
}

function parseNot(state: ParserState): SpannedProp | null {
  skipWhitespace(state);
  const start = state.pos;

  if (tryMatch(state, ['!', '~', '¬', 'not'])) {
    skipWhitespace(state);
    const inner = parseNot(state);
    if (!inner) return null;
    return withSpan(pNot(inner), span(start, state.pos));
  }

  return parseAtom(state);
}

function parseAnd(state: ParserState): SpannedProp | null {
  let left = parseNot(state);
  if (!left) return null;

  while (true) {
    skipWhitespace(state);
    const beforeOp = state.pos;
    if (tryMatch(state, ['&&', '&', '∧', 'and'])) {
      skipWhitespace(state);
      const right = parseNot(state);
      if (!right) return null;
      left = withSpan(pAnd(left, right), span(left.span.start, state.pos));
    } else {
      state.pos = beforeOp;
      break;
    }
  }

  return left;
}

function parseOr(state: ParserState): SpannedProp | null {
  let left = parseAnd(state);
  if (!left) return null;

  while (true) {
    skipWhitespace(state);
    const beforeOp = state.pos;
    if (tryMatch(state, ['||', '|', '∨', 'or'])) {
      skipWhitespace(state);
      const right = parseAnd(state);
      if (!right) return null;
      left = withSpan(pOr(left, right), span(left.span.start, state.pos));
    } else {
      state.pos = beforeOp;
      break;
    }
  }

  return left;
}

function parseImplies(state: ParserState): SpannedProp | null {
  let left = parseOr(state);
  if (!left) return null;

  while (true) {
    skipWhitespace(state);
    const beforeOp = state.pos;
    if (tryMatch(state, ['->', '→', '=>', 'implies'])) {
      skipWhitespace(state);
      const right = parseOr(state);
      if (!right) return null;
      left = withSpan(pImplies(left, right), span(left.span.start, state.pos));
    } else {
      state.pos = beforeOp;
      break;
    }
  }

  return left;
}

function parseIff(state: ParserState): SpannedProp | null {
  let left = parseImplies(state);
  if (!left) return null;

  while (true) {
    skipWhitespace(state);
    const beforeOp = state.pos;
    if (tryMatch(state, ['<->', '↔', 'iff'])) {
      skipWhitespace(state);
      const right = parseImplies(state);
      if (!right) return null;
      left = withSpan(pIff(left, right), span(left.span.start, state.pos));
    } else {
      state.pos = beforeOp;
      break;
    }
  }

  return left;
}

function parseExpr(state: ParserState): SpannedProp | null {
  return parseIff(state);
}

// Main entry point
export function parse(input: string): ParseResult {
  const state = createState(input);
  skipWhitespace(state);

  const result = parseExpr(state);

  skipWhitespace(state);

  if (result && state.pos >= state.input.length) {
    return { ok: true, value: result, remaining: '', position: state.pos };
  }

  // Build error message
  const expected = state.furthestExpected;
  let msg = 'Parse error';
  if (expected.length > 0) {
    const items = expected.map(e =>
      e.kind === 'token' ? `'${e.token}'` : `<${e.name}>`
    );
    msg = `Expected ${items.join(' or ')}`;
  }
  if (state.pos < state.input.length && result) {
    msg += `, found '${state.input[state.pos]}'`;
  }

  return {
    ok: false,
    partial: result,
    error: makeError(state, msg)
  };
}

// Format error for display
export function formatError(error: ParseErrorInfo): string {
  const expected = error.expected.map(e =>
    e.kind === 'token' ? `'${e.token}'` : `<${e.name}>`
  ).join(', ');

  return `${error.message}
Position: ${error.position}
Context: ${error.context}
Expected: ${expected}${error.found ? `\nFound: '${error.found}'` : ''}`;
}

// Get error underline for input display
export function getErrorUnderline(input: string, error: ParseErrorInfo): string {
  const before = ' '.repeat(error.position);
  const pointer = '^';
  return before + pointer;
}
