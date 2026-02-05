// HornSAT solver with trace for animation

import type { HornFormula } from '$lib/ast/horn';
import { classifyHornClause } from '$lib/ast/horn';
import type { AlgorithmTrace } from '../trace';
import { createTrace, addStep } from '../trace';
import type { HornSATState } from '$lib/nodes/types';

export interface HornSATResult {
  satisfiable: boolean;
  trace: AlgorithmTrace<HornSATState>;
  finalSatisfied: Set<string>;
}

function cloneState(state: HornSATState): HornSATState {
  return {
    satisfied: new Set(state.satisfied),
    firedRules: [...state.firedRules],
    goalReached: state.goalReached,
  };
}

export function solveHornSATWithTrace(formula: HornFormula): HornSATResult {
  let trace = createTrace<HornSATState>();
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

  trace = addStep(
    trace,
    initialFacts.length > 0
      ? `Initialize facts: {${initialFacts.join(', ')}}`
      : 'No initial facts',
    cloneState({
      satisfied: new Set(satisfied),
      firedRules: [...firedRuleIndices],
      goalReached: false,
    }),
    { clauses: [...firedRuleIndices] }
  );

  // Check goals after initial facts
  if (checkGoals(formula, satisfied)) {
    const state = cloneState({
      satisfied: new Set(satisfied),
      firedRules: [...firedRuleIndices],
      goalReached: true,
    });
    trace = addStep(trace, 'Goal contradiction reached!', state);
    return { satisfiable: false, trace, finalSatisfied: new Set(satisfied) };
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
      trace = addStep(
        trace,
        newlyDerived.length > 0
          ? `Derive: {${newlyDerived.join(', ')}}`
          : 'No new derivations (rule already satisfied)',
        cloneState({
          satisfied: new Set(satisfied),
          firedRules: [...firedRuleIndices],
          goalReached: false,
        }),
        { clauses: newFired, nodes: newlyDerived }
      );

      // Check goals
      if (checkGoals(formula, satisfied)) {
        const state = cloneState({
          satisfied: new Set(satisfied),
          firedRules: [...firedRuleIndices],
          goalReached: true,
        });
        trace = addStep(trace, 'Goal contradiction reached!', state);
        return { satisfiable: false, trace, finalSatisfied: new Set(satisfied) };
      }
    }
  }

  // Fixpoint reached
  trace = addStep(
    trace,
    'Fixpoint reached — no more rules can fire',
    cloneState({
      satisfied: new Set(satisfied),
      firedRules: [...firedRuleIndices],
      goalReached: false,
    })
  );

  return {
    satisfiable: true,
    trace,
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
