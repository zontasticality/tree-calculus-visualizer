// Simple recursive descent parser for propositional logic
// Grammar:
//   expr     = iff
//   iff      = implies (('<->' | '↔') implies)*
//   implies  = or (('->' | '→' | '=>') or)*
//   or       = and (('|' | '||' | '∨' | 'or') and)*
//   and      = not (('&' | '&&' | '∧' | 'and') not)*
//   not      = ('!' | '~' | '¬' | 'not') not | atom
//   atom     = var | 'true' | 'false' | '(' expr ')'
//   var      = [a-zA-Z][a-zA-Z0-9_]*

import { type Prop, pVar, pNot, pAnd, pOr, pImplies, pIff, pTrue, pFalse } from '$lib/ast/propositional';

export class ParseError extends Error {
  constructor(message: string, public position: number) {
    super(message);
    this.name = 'ParseError';
  }
}

class Parser {
  private pos = 0;

  constructor(private input: string) {}

  parse(): Prop {
    this.skipWhitespace();
    const result = this.parseExpr();
    this.skipWhitespace();
    if (this.pos < this.input.length) {
      throw new ParseError(`Unexpected character: ${this.input[this.pos]}`, this.pos);
    }
    return result;
  }

  private parseExpr(): Prop {
    return this.parseIff();
  }

  private parseIff(): Prop {
    let left = this.parseImplies();
    this.skipWhitespace();

    while (this.matchAny(['<->', '↔', 'iff'])) {
      this.skipWhitespace();
      const right = this.parseImplies();
      left = pIff(left, right);
      this.skipWhitespace();
    }

    return left;
  }

  private parseImplies(): Prop {
    let left = this.parseOr();
    this.skipWhitespace();

    while (this.matchAny(['->', '→', '=>', 'implies'])) {
      this.skipWhitespace();
      const right = this.parseOr();
      left = pImplies(left, right);
      this.skipWhitespace();
    }

    return left;
  }

  private parseOr(): Prop {
    let left = this.parseAnd();
    this.skipWhitespace();

    while (this.matchAny(['||', '|', '∨', 'or'])) {
      this.skipWhitespace();
      const right = this.parseAnd();
      left = pOr(left, right);
      this.skipWhitespace();
    }

    return left;
  }

  private parseAnd(): Prop {
    let left = this.parseNot();
    this.skipWhitespace();

    while (this.matchAny(['&&', '&', '∧', 'and'])) {
      this.skipWhitespace();
      const right = this.parseNot();
      left = pAnd(left, right);
      this.skipWhitespace();
    }

    return left;
  }

  private parseNot(): Prop {
    this.skipWhitespace();

    if (this.matchAny(['!', '~', '¬', 'not'])) {
      this.skipWhitespace();
      return pNot(this.parseNot());
    }

    return this.parseAtom();
  }

  private parseAtom(): Prop {
    this.skipWhitespace();

    if (this.match('(')) {
      this.skipWhitespace();
      const expr = this.parseExpr();
      this.skipWhitespace();
      if (!this.match(')')) {
        throw new ParseError('Expected closing parenthesis', this.pos);
      }
      return expr;
    }

    if (this.matchAny(['true', 'T', '⊤', '1'])) {
      return pTrue;
    }

    if (this.matchAny(['false', 'F', '⊥', '0'])) {
      return pFalse;
    }

    // Variable
    const varMatch = this.input.slice(this.pos).match(/^[a-zA-Z][a-zA-Z0-9_]*/);
    if (varMatch) {
      const name = varMatch[0];
      // Make sure it's not a keyword
      if (['and', 'or', 'not', 'implies', 'iff', 'true', 'false'].includes(name.toLowerCase())) {
        throw new ParseError(`Unexpected keyword: ${name}`, this.pos);
      }
      this.pos += name.length;
      return pVar(name);
    }

    throw new ParseError(
      this.pos < this.input.length
        ? `Unexpected character: ${this.input[this.pos]}`
        : 'Unexpected end of input',
      this.pos
    );
  }

  private skipWhitespace(): void {
    while (this.pos < this.input.length && /\s/.test(this.input[this.pos])) {
      this.pos++;
    }
  }

  private match(str: string): boolean {
    if (this.input.slice(this.pos).startsWith(str)) {
      // For word tokens, make sure we're not in the middle of an identifier
      if (/^[a-z]+$/i.test(str)) {
        const nextChar = this.input[this.pos + str.length];
        if (nextChar && /[a-zA-Z0-9_]/.test(nextChar)) {
          return false;
        }
      }
      this.pos += str.length;
      return true;
    }
    return false;
  }

  private matchAny(strs: string[]): boolean {
    // Sort by length descending to match longer strings first
    const sorted = [...strs].sort((a, b) => b.length - a.length);
    for (const str of sorted) {
      if (this.match(str)) {
        return true;
      }
    }
    return false;
  }
}

export function parseProp(input: string): Prop {
  return new Parser(input).parse();
}
