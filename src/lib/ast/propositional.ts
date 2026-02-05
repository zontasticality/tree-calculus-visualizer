// Propositional Logic AST

export type Prop =
  | { kind: 'var'; name: string }
  | { kind: 'not'; inner: Prop }
  | { kind: 'and'; left: Prop; right: Prop }
  | { kind: 'or'; left: Prop; right: Prop }
  | { kind: 'implies'; left: Prop; right: Prop }
  | { kind: 'iff'; left: Prop; right: Prop }
  | { kind: 'true' }
  | { kind: 'false' };

// Constructors
export const pVar = (name: string): Prop => ({ kind: 'var', name });
export const pNot = (inner: Prop): Prop => ({ kind: 'not', inner });
export const pAnd = (left: Prop, right: Prop): Prop => ({ kind: 'and', left, right });
export const pOr = (left: Prop, right: Prop): Prop => ({ kind: 'or', left, right });
export const pImplies = (left: Prop, right: Prop): Prop => ({ kind: 'implies', left, right });
export const pIff = (left: Prop, right: Prop): Prop => ({ kind: 'iff', left, right });
export const pTrue: Prop = { kind: 'true' };
export const pFalse: Prop = { kind: 'false' };

// Convert to TeX string
export function toTex(prop: Prop, parentPrecedence: number = 0): string {
  const wrap = (s: string, myPrecedence: number) =>
    myPrecedence < parentPrecedence ? `(${s})` : s;

  switch (prop.kind) {
    case 'var':
      return prop.name;
    case 'true':
      return '\\top';
    case 'false':
      return '\\bot';
    case 'not':
      return `\\neg ${toTex(prop.inner, 5)}`;
    case 'and':
      return wrap(`${toTex(prop.left, 4)} \\land ${toTex(prop.right, 4)}`, 3);
    case 'or':
      return wrap(`${toTex(prop.left, 3)} \\lor ${toTex(prop.right, 3)}`, 2);
    case 'implies':
      return wrap(`${toTex(prop.left, 2)} \\to ${toTex(prop.right, 1)}`, 1);
    case 'iff':
      return wrap(`${toTex(prop.left, 1)} \\leftrightarrow ${toTex(prop.right, 1)}`, 0);
  }
}

// Get all variables in a proposition
export function getVars(prop: Prop): Set<string> {
  switch (prop.kind) {
    case 'var':
      return new Set([prop.name]);
    case 'true':
    case 'false':
      return new Set();
    case 'not':
      return getVars(prop.inner);
    case 'and':
    case 'or':
    case 'implies':
    case 'iff':
      return new Set([...getVars(prop.left), ...getVars(prop.right)]);
  }
}
