import type { HornFormula, HornClause } from '$lib/ast/horn';
import { classifyHornClause } from '$lib/ast/horn';

export interface SolverStep {
  description: string;
  newlyDerived: string[];
  firedRules: number[]; // indices into formula
  satisfiedSet: Set<string>;
  goalReached: boolean;
}

export interface SolverResult {
  steps: SolverStep[];
  satisfiable: boolean;
  finalSatisfied: Set<string>;
}

export function solveHornSAT(formula: HornFormula): SolverResult {
  const steps: SolverStep[] = [];
  const satisfied = new Set<string>();
  const firedRuleIndices = new Set<number>();

  // Step 0: collect facts
  const initialFacts: string[] = [];
  for (let i = 0; i < formula.length; i++) {
    const clause = formula[i];
    if (classifyHornClause(clause) === 'fact') {
      initialFacts.push(clause.positive!);
      satisfied.add(clause.positive!);
      firedRuleIndices.add(i);
    }
  }

  steps.push({
    description: initialFacts.length > 0
      ? `Initialize facts: {${initialFacts.join(', ')}}`
      : 'No initial facts',
    newlyDerived: [...initialFacts],
    firedRules: [...firedRuleIndices],
    satisfiedSet: new Set(satisfied),
    goalReached: false,
  });

  // Check goals after initial facts
  if (checkGoals(formula, satisfied)) {
    steps[steps.length - 1].goalReached = true;
    return { steps, satisfiable: false, finalSatisfied: new Set(satisfied) };
  }

  // Forward chaining loop
  let changed = true;
  while (changed) {
    changed = false;
    const newlyDerived: string[] = [];
    const newFired: number[] = [];

    for (let i = 0; i < formula.length; i++) {
      if (firedRuleIndices.has(i)) continue;
      const clause = formula[i];
      const type = classifyHornClause(clause);

      if (type === 'rule') {
        // Check if all antecedents are satisfied
        if (clause.negatives.every(n => satisfied.has(n))) {
          if (!satisfied.has(clause.positive!)) {
            satisfied.add(clause.positive!);
            newlyDerived.push(clause.positive!);
            changed = true;
          }
          firedRuleIndices.add(i);
          newFired.push(i);
        }
      }
    }

    if (newlyDerived.length > 0 || newFired.length > 0) {
      steps.push({
        description: newlyDerived.length > 0
          ? `Derive: {${newlyDerived.join(', ')}}`
          : 'No new derivations (rule already satisfied)',
        newlyDerived,
        firedRules: newFired,
        satisfiedSet: new Set(satisfied),
        goalReached: false,
      });

      // Check goals
      if (checkGoals(formula, satisfied)) {
        steps[steps.length - 1].goalReached = true;
        return { steps, satisfiable: false, finalSatisfied: new Set(satisfied) };
      }
    }
  }

  // Fixpoint reached
  steps.push({
    description: 'Fixpoint reached — no more rules can fire',
    newlyDerived: [],
    firedRules: [],
    satisfiedSet: new Set(satisfied),
    goalReached: false,
  });

  return {
    steps,
    satisfiable: true,
    finalSatisfied: new Set(satisfied),
  };
}

function checkGoals(formula: HornFormula, satisfied: Set<string>): boolean {
  for (const clause of formula) {
    if (classifyHornClause(clause) === 'goal') {
      // Goal clause: all negatives satisfied means contradiction
      if (clause.negatives.every(n => satisfied.has(n))) {
        return true;
      }
    }
  }
  return false;
}
