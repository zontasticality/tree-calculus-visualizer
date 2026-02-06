// Combinatory Logic AST
// Supports SKI combinators and application

export type CombTerm =
  | { kind: 'var'; name: string }
  | { kind: 'S' }
  | { kind: 'K' }
  | { kind: 'I' }
  | { kind: 'app'; left: CombTerm; right: CombTerm };

// Constructors
export const cVar = (name: string): CombTerm => ({ kind: 'var', name });
export const cS: CombTerm = { kind: 'S' };
export const cK: CombTerm = { kind: 'K' };
export const cI: CombTerm = { kind: 'I' };
export const cApp = (left: CombTerm, right: CombTerm): CombTerm => ({ kind: 'app', left, right });

// Convert to string representation
export function combToString(term: CombTerm, parentIsApp = false): string {
  switch (term.kind) {
    case 'var':
      return term.name;
    case 'S':
      return 'S';
    case 'K':
      return 'K';
    case 'I':
      return 'I';
    case 'app': {
      const str = `${combToString(term.left, true)} ${combToString(term.right, false)}`;
      // Wrap in parens if we're the right side of an app (to show associativity)
      return parentIsApp ? str : `(${str})`;
    }
  }
}

// More compact string representation (left-associative by default)
export function combToStringCompact(term: CombTerm): string {
  switch (term.kind) {
    case 'var':
      return term.name;
    case 'S':
      return 'S';
    case 'K':
      return 'K';
    case 'I':
      return 'I';
    case 'app': {
      const left = combToStringCompact(term.left);
      const right = term.right.kind === 'app'
        ? `(${combToStringCompact(term.right)})`
        : combToStringCompact(term.right);
      return `${left}${right}`;
    }
  }
}

// Convert to TeX string
export function combToTex(term: CombTerm): string {
  switch (term.kind) {
    case 'var':
      return term.name;
    case 'S':
      return '\\mathbf{S}';
    case 'K':
      return '\\mathbf{K}';
    case 'I':
      return '\\mathbf{I}';
    case 'app': {
      const left = combToTex(term.left);
      const right = term.right.kind === 'app'
        ? `(${combToTex(term.right)})`
        : combToTex(term.right);
      return `${left}\\,${right}`;
    }
  }
}

// Get all free variables in a term
export function freeVars(term: CombTerm): Set<string> {
  switch (term.kind) {
    case 'var':
      return new Set([term.name]);
    case 'S':
    case 'K':
    case 'I':
      return new Set();
    case 'app':
      return new Set([...freeVars(term.left), ...freeVars(term.right)]);
  }
}

// Check if a variable is free in a term
export function isFreeIn(name: string, term: CombTerm): boolean {
  return freeVars(term).has(name);
}

// Substitute a term for a variable
export function substitute(term: CombTerm, varName: string, replacement: CombTerm): CombTerm {
  switch (term.kind) {
    case 'var':
      return term.name === varName ? replacement : term;
    case 'S':
    case 'K':
    case 'I':
      return term;
    case 'app':
      return cApp(
        substitute(term.left, varName, replacement),
        substitute(term.right, varName, replacement)
      );
  }
}

/**
 * Bracket abstraction: convert a term with a free variable to a combinator term
 *
 * [x].x = I
 * [x].c = K c  (where x is not free in c)
 * [x].(E1 E2) = S ([x].E1) ([x].E2)
 *
 * This is the "standard" bracket abstraction algorithm.
 * More efficient variants (like the BCKW system or Turner's optimizations) exist.
 */
export function bracketAbstract(term: CombTerm, varName: string): CombTerm {
  switch (term.kind) {
    case 'var':
      if (term.name === varName) {
        // [x].x = I
        return cI;
      } else {
        // [x].y = K y
        return cApp(cK, term);
      }

    case 'S':
    case 'K':
    case 'I':
      // [x].c = K c
      return cApp(cK, term);

    case 'app': {
      // [x].(E1 E2) = S ([x].E1) ([x].E2)
      const left = bracketAbstract(term.left, varName);
      const right = bracketAbstract(term.right, varName);
      return cApp(cApp(cS, left), right);
    }
  }
}

/**
 * Optimized bracket abstraction with common optimizations:
 * - [x].c = K c (when x not free in c)
 * - [x].x = I
 * - [x].(c x) = c (when x not free in c) -- eta reduction
 * - [x].(E1 E2) = S ([x].E1) ([x].E2)
 */
export function bracketAbstractOptimized(term: CombTerm, varName: string): CombTerm {
  // If x is not free in term, use K
  if (!isFreeIn(varName, term)) {
    return cApp(cK, term);
  }

  switch (term.kind) {
    case 'var':
      // Must be the variable we're abstracting (we checked above)
      return cI;

    case 'S':
    case 'K':
    case 'I':
      // Should not reach here (no free vars in combinators)
      return cApp(cK, term);

    case 'app': {
      // Check for eta reduction: [x].(E x) = E when x not free in E
      if (term.right.kind === 'var' && term.right.name === varName && !isFreeIn(varName, term.left)) {
        return term.left;
      }

      // General case: [x].(E1 E2) = S ([x].E1) ([x].E2)
      const left = bracketAbstractOptimized(term.left, varName);
      const right = bracketAbstractOptimized(term.right, varName);
      return cApp(cApp(cS, left), right);
    }
  }
}

// Reduction rules for SKI combinators
export type ReductionStep = {
  before: CombTerm;
  after: CombTerm;
  rule: 'I' | 'K' | 'S';
  position: string; // Path to redex
};

// Check if a term is a redex (reducible expression)
export function isRedex(term: CombTerm): 'I' | 'K' | 'S' | null {
  if (term.kind !== 'app') return null;

  // I x -> x
  if (term.left.kind === 'I') {
    return 'I';
  }

  // K x y -> x
  if (term.left.kind === 'app' && term.left.left.kind === 'K') {
    return 'K';
  }

  // S f g x -> f x (g x)
  if (
    term.left.kind === 'app' &&
    term.left.left.kind === 'app' &&
    term.left.left.left.kind === 'S'
  ) {
    return 'S';
  }

  return null;
}

// Perform one reduction step at the root
export function reduceRoot(term: CombTerm): CombTerm | null {
  const rule = isRedex(term);
  if (!rule) return null;

  if (term.kind !== 'app') return null;

  switch (rule) {
    case 'I':
      // I x -> x
      return term.right;

    case 'K':
      // K x y -> x
      if (term.left.kind === 'app') {
        return term.left.right;
      }
      return null;

    case 'S':
      // S f g x -> f x (g x)
      if (
        term.left.kind === 'app' &&
        term.left.left.kind === 'app'
      ) {
        const f = term.left.left.right;
        const g = term.left.right;
        const x = term.right;
        return cApp(cApp(f, x), cApp(g, x));
      }
      return null;
  }
}

// Find leftmost outermost redex and reduce it
export function reduceStep(term: CombTerm): { result: CombTerm; step: ReductionStep } | null {
  // Try to reduce at root first
  const rootReduced = reduceRoot(term);
  const rootRule = isRedex(term);
  if (rootReduced !== null && rootRule !== null) {
    return {
      result: rootReduced,
      step: { before: term, after: rootReduced, rule: rootRule, position: 'root' }
    };
  }

  // Otherwise, try to reduce in subterms (leftmost)
  if (term.kind === 'app') {
    // Try left first
    const leftResult = reduceStep(term.left);
    if (leftResult) {
      return {
        result: cApp(leftResult.result, term.right),
        step: { ...leftResult.step, position: `left.${leftResult.step.position}` }
      };
    }

    // Then try right
    const rightResult = reduceStep(term.right);
    if (rightResult) {
      return {
        result: cApp(term.left, rightResult.result),
        step: { ...rightResult.step, position: `right.${rightResult.step.position}` }
      };
    }
  }

  return null;
}

// Check if a term is in normal form (no redexes)
export function isNormalForm(term: CombTerm): boolean {
  return reduceStep(term) === null;
}

// Reduce to normal form (with step limit to prevent infinite loops)
export function reduceToNormalForm(term: CombTerm, maxSteps = 100): { result: CombTerm; steps: ReductionStep[] } {
  const steps: ReductionStep[] = [];
  let current = term;

  for (let i = 0; i < maxSteps; i++) {
    const reduction = reduceStep(current);
    if (!reduction) break;

    steps.push(reduction.step);
    current = reduction.result;
  }

  return { result: current, steps };
}

// Type for combinator terms (Curry-Howard correspondence)
// Types are identical to propositional formulas:
// S : (a -> b -> c) -> (a -> b) -> a -> c
// K : a -> b -> a
// I : a -> a
export function getCombinatorType(term: CombTerm): string | null {
  switch (term.kind) {
    case 'S':
      return '(a -> b -> c) -> (a -> b) -> a -> c';
    case 'K':
      return 'a -> b -> a';
    case 'I':
      return 'a -> a';
    default:
      return null;
  }
}
