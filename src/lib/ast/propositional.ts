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

// Evaluate a proposition with a given variable assignment
export function evaluate(prop: Prop, assignment: Map<string, boolean>): boolean {
  switch (prop.kind) {
    case 'var':
      return assignment.get(prop.name) ?? false;
    case 'true':
      return true;
    case 'false':
      return false;
    case 'not':
      return !evaluate(prop.inner, assignment);
    case 'and':
      return evaluate(prop.left, assignment) && evaluate(prop.right, assignment);
    case 'or':
      return evaluate(prop.left, assignment) || evaluate(prop.right, assignment);
    case 'implies':
      return !evaluate(prop.left, assignment) || evaluate(prop.right, assignment);
    case 'iff':
      return evaluate(prop.left, assignment) === evaluate(prop.right, assignment);
  }
}

// Generate all possible variable assignments for a set of variables
export function generateAssignments(vars: string[]): Map<string, boolean>[] {
  const n = vars.length;
  const assignments: Map<string, boolean>[] = [];
  const totalCombinations = 1 << n; // 2^n

  for (let i = 0; i < totalCombinations; i++) {
    const assignment = new Map<string, boolean>();
    for (let j = 0; j < n; j++) {
      // Bit j of i determines the value for vars[j]
      assignment.set(vars[j], ((i >> (n - 1 - j)) & 1) === 1);
    }
    assignments.push(assignment);
  }

  return assignments;
}
