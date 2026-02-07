// Bracket Abstraction Transform
// Converts propositional formulas to combinator proof terms via Curry-Howard correspondence
//
// The Curry-Howard correspondence relates:
// - Propositions <-> Types
// - Proofs <-> Programs (Combinator terms)
//
// For intuitionistic logic:
// - A -> B  corresponds to  A -> B (function type)
// - A & B   corresponds to  A * B (product type)
// - A | B   corresponds to  A + B (sum type)
//
// The SKI combinators have types:
// - I : a -> a                             (identity)
// - K : a -> b -> a                        (constant function)
// - S : (a -> b -> c) -> (a -> b) -> a -> c (substitution)
//
// This transform finds a proof term (if one exists) for a tautology.

import type { Prop } from '$lib/ast/propositional';
import type { CombTerm } from '$lib/ast/combinator';
import { cS, cK, cI, cVar, cApp, bracketAbstractOptimized, combToStringCompact } from '$lib/ast/combinator';
import type { AlgorithmTrace } from '../trace';
import { createTrace, addStep } from '../trace';

// Transform state for animation
export interface BracketAbstractionState {
  currentFormula: Prop | null;
  currentTerm: CombTerm | null;
  context: Map<string, CombTerm>; // Variable assumptions
  step: string;
}

export interface BracketAbstractionResult {
  term: CombTerm | null; // null if formula is not provable
  trace: AlgorithmTrace<BracketAbstractionState>;
}

// Convert a proposition type to string (for display)
function propToTypeStr(prop: Prop): string {
  switch (prop.kind) {
    case 'var': return prop.name;
    case 'true': return 'T';
    case 'false': return 'F';
    case 'not': return `~${propToTypeStr(prop.inner)}`;
    case 'and': return `(${propToTypeStr(prop.left)} & ${propToTypeStr(prop.right)})`;
    case 'or': return `(${propToTypeStr(prop.left)} | ${propToTypeStr(prop.right)})`;
    case 'implies': return `(${propToTypeStr(prop.left)} -> ${propToTypeStr(prop.right)})`;
    case 'iff': return `(${propToTypeStr(prop.left)} <-> ${propToTypeStr(prop.right)})`;
  }
}

/**
 * Find a proof term for an implicational formula using proof search.
 *
 * This implements a simple proof search for the implicational fragment
 * of intuitionistic logic. The key rules are:
 *
 * 1. If we need to prove A and have A in context, return the variable
 * 2. If we need to prove A -> B, abstract over A and prove B
 * 3. If we have (A -> B) in context and can prove A, apply to get B
 *
 * Returns null if no proof exists (formula is not a tautology).
 */
function findProofTerm(
  formula: Prop,
  context: Map<string, { type: Prop; term: CombTerm }>,
  trace: AlgorithmTrace<BracketAbstractionState>,
  varCounter: { count: number }
): { term: CombTerm; trace: AlgorithmTrace<BracketAbstractionState> } | null {
  // Case 1: Formula is a variable - look it up in context
  if (formula.kind === 'var') {
    const binding = context.get(formula.name);
    if (binding && binding.type.kind === 'var' && binding.type.name === formula.name) {
      trace = addStep(trace, `Found ${formula.name} in context`, {
        currentFormula: formula,
        currentTerm: binding.term,
        context: new Map([...context.entries()].map(([k, v]) => [k, v.term])),
        step: 'lookup'
      });
      return { term: binding.term, trace };
    }

    // Try to find a term of this type
    for (const [name, binding] of context) {
      if (propsEqual(binding.type, formula)) {
        trace = addStep(trace, `Found ${propToTypeStr(formula)} via ${name}`, {
          currentFormula: formula,
          currentTerm: binding.term,
          context: new Map([...context.entries()].map(([k, v]) => [k, v.term])),
          step: 'lookup'
        });
        return { term: binding.term, trace };
      }
    }
  }

  // Case 2: Formula is an implication A -> B
  // To prove A -> B, assume A and prove B
  if (formula.kind === 'implies') {
    const freshVar = `x${varCounter.count++}`;
    const varTerm = cVar(freshVar);

    trace = addStep(trace, `To prove ${propToTypeStr(formula)}, assume ${propToTypeStr(formula.left)}`, {
      currentFormula: formula,
      currentTerm: null,
      context: new Map([...context.entries()].map(([k, v]) => [k, v.term])),
      step: 'intro'
    });

    // Add assumption to context
    const extendedContext = new Map(context);
    extendedContext.set(freshVar, { type: formula.left, term: varTerm });

    // Recursively prove the consequent
    const bodyResult = findProofTerm(formula.right, extendedContext, trace, varCounter);
    if (bodyResult === null) return null;

    // Abstract over the assumed variable
    const abstracted = bracketAbstractOptimized(bodyResult.term, freshVar);

    trace = addStep(bodyResult.trace, `Abstract ${freshVar} to get ${combToStringCompact(abstracted)}`, {
      currentFormula: formula,
      currentTerm: abstracted,
      context: new Map([...context.entries()].map(([k, v]) => [k, v.term])),
      step: 'abstract'
    });

    return { term: abstracted, trace };
  }

  // Case 3: Try to use modus ponens
  // If we have (A -> formula) in context and can prove A, we get formula
  for (const [name, binding] of context) {
    if (binding.type.kind === 'implies' && propsEqual(binding.type.right, formula)) {
      // Try to prove the antecedent
      const antecedentResult = findProofTerm(binding.type.left, context, trace, varCounter);
      if (antecedentResult !== null) {
        const applied = cApp(binding.term, antecedentResult.term);

        trace = addStep(antecedentResult.trace, `Apply ${name} to get ${propToTypeStr(formula)}`, {
          currentFormula: formula,
          currentTerm: applied,
          context: new Map([...context.entries()].map(([k, v]) => [k, v.term])),
          step: 'apply'
        });

        return { term: applied, trace };
      }
    }
  }

  // Case 4: True is always provable with I (identity on unit)
  if (formula.kind === 'true') {
    trace = addStep(trace, `True is trivially provable`, {
      currentFormula: formula,
      currentTerm: cI,
      context: new Map([...context.entries()].map(([k, v]) => [k, v.term])),
      step: 'trivial'
    });
    return { term: cI, trace };
  }

  // Could not find a proof
  return null;
}

// Check if two propositions are structurally equal
function propsEqual(a: Prop, b: Prop): boolean {
  if (a.kind !== b.kind) return false;

  switch (a.kind) {
    case 'var':
      return b.kind === 'var' && a.name === b.name;
    case 'true':
    case 'false':
      return true;
    case 'not':
      return b.kind === 'not' && propsEqual(a.inner, b.inner);
    case 'and':
    case 'or':
    case 'implies':
    case 'iff':
      return (
        (b.kind === 'and' || b.kind === 'or' || b.kind === 'implies' || b.kind === 'iff') &&
        a.kind === b.kind &&
        propsEqual(a.left, b.left) &&
        propsEqual(a.right, b.right)
      );
  }
}

/**
 * Convert a propositional formula to a combinator term (proof term)
 * via the Curry-Howard correspondence.
 *
 * Only works for the implicational fragment of intuitionistic logic.
 * Returns null if the formula is not provable (not a tautology in intuitionistic logic).
 */
export function formulaToCombinator(formula: Prop): BracketAbstractionResult {
  let trace = createTrace<BracketAbstractionState>();

  trace = addStep(trace, `Finding proof term for ${propToTypeStr(formula)}`, {
    currentFormula: formula,
    currentTerm: null,
    context: new Map(),
    step: 'start'
  });

  // Check if formula uses only implications (implicational fragment)
  if (!isImplicational(formula)) {
    trace = addStep(trace, `Only the implicational fragment is supported (formulas using only variables, true, and →). Connectives like ∧, ∨, ¬, ↔ cannot be converted to SKI proof terms.`, {
      currentFormula: formula,
      currentTerm: null,
      context: new Map(),
      step: 'error'
    });
    return { term: null, trace };
  }

  const result = findProofTerm(formula, new Map(), trace, { count: 0 });

  if (result === null) {
    trace = addStep(trace, `No proof found - formula is not a tautology`, {
      currentFormula: formula,
      currentTerm: null,
      context: new Map(),
      step: 'fail'
    });
    return { term: null, trace };
  }

  trace = addStep(result.trace, `Proof found: ${combToStringCompact(result.term)}`, {
    currentFormula: null,
    currentTerm: result.term,
    context: new Map(),
    step: 'done'
  });

  return { term: result.term, trace: result.trace };
}

// Check if a formula uses only implications and variables (implicational fragment)
function isImplicational(formula: Prop): boolean {
  switch (formula.kind) {
    case 'var':
    case 'true':
      return true;
    case 'false':
    case 'not':
    case 'and':
    case 'or':
    case 'iff':
      return false;
    case 'implies':
      return isImplicational(formula.left) && isImplicational(formula.right);
  }
}

/**
 * Some well-known tautologies and their proof terms:
 *
 * I = a -> a                    (identity)
 * K = a -> b -> a               (constant)
 * S = (a -> b -> c) -> (a -> b) -> a -> c (substitution)
 *
 * Example derivations:
 * - a -> a : I
 * - a -> b -> a : K
 * - (a -> b -> c) -> (a -> b) -> a -> c : S
 * - (a -> b) -> (b -> c) -> a -> c : S(K S)K (composition)
 */

// Predefined combinator terms for common tautologies
export const KNOWN_COMBINATORS = {
  identity: cI,                           // a -> a
  constant: cK,                           // a -> b -> a
  flip: cApp(cApp(cS, cApp(cK, cApp(cS, cI))), cK), // a -> b -> c -> a -> c -> b (flip)
  compose: cApp(cApp(cS, cApp(cK, cS)), cK),        // (b -> c) -> (a -> b) -> a -> c
};
