// Resolution SAT solver
// Derive new clauses until empty clause (UNSAT) or saturation (SAT)

import type { CNF, Clause, Literal } from '$lib/ast/horn';
import type { AlgorithmTrace } from '../trace';
import { createTrace, addStep } from '../trace';

// Resolution trace state
export interface ResolutionState {
  // All clauses (original + derived)
  clauses: Clause[];
  // Pair currently being resolved (indices)
  resolvingPair: [number, number] | null;
  // Variable being resolved on
  resolvingVariable: string | null;
  // Most recently derived resolvent
  resolvent: Clause | null;
  // Whether empty clause was found
  emptyClauseFound: boolean;
  // Proof DAG: resolvent index -> [parent1, parent2, variable]
  proofParents: Map<number, [number, number, string]>;
}

export interface ResolutionResult {
  satisfiable: boolean;
  trace: AlgorithmTrace<ResolutionState>;
  // If UNSAT, the proof tree (clause indices leading to empty clause)
  proofParents: Map<number, [number, number, string]>;
}

// Check if a clause is a tautology (contains both p and ~p)
function isTautology(clause: Clause): boolean {
  const positives = new Set(clause.filter(l => l.polarity === 'positive').map(l => l.name));
  const negatives = new Set(clause.filter(l => l.polarity === 'negative').map(l => l.name));
  for (const p of positives) {
    if (negatives.has(p)) return true;
  }
  return false;
}

// Normalize a clause: remove duplicates and sort
function normalizeClause(clause: Clause): Clause {
  const seen = new Set<string>();
  const result: Literal[] = [];
  for (const lit of clause) {
    const key = `${lit.polarity}:${lit.name}`;
    if (!seen.has(key)) {
      seen.add(key);
      result.push(lit);
    }
  }
  return result.sort((a, b) => {
    if (a.name !== b.name) return a.name.localeCompare(b.name);
    return a.polarity.localeCompare(b.polarity);
  });
}

// Get a string key for a clause (for detecting duplicates)
function clauseKey(clause: Clause): string {
  return normalizeClause(clause)
    .map(l => `${l.polarity === 'negative' ? '~' : ''}${l.name}`)
    .join('|');
}

// Format clause for display
function clauseStr(clause: Clause): string {
  if (clause.length === 0) return '[]';
  return clause.map(l => `${l.polarity === 'negative' ? '~' : ''}${l.name}`).join(' | ');
}

// Find resolving variables between two clauses
function findResolvingVars(c1: Clause, c2: Clause): string[] {
  const vars: string[] = [];
  const pos1 = new Set(c1.filter(l => l.polarity === 'positive').map(l => l.name));
  const neg1 = new Set(c1.filter(l => l.polarity === 'negative').map(l => l.name));
  const pos2 = new Set(c2.filter(l => l.polarity === 'positive').map(l => l.name));
  const neg2 = new Set(c2.filter(l => l.polarity === 'negative').map(l => l.name));

  // Variable p can be resolved if: p in pos1 and ~p in neg2, or ~p in neg1 and p in pos2
  for (const p of pos1) {
    if (neg2.has(p)) vars.push(p);
  }
  for (const p of neg1) {
    if (pos2.has(p) && !vars.includes(p)) vars.push(p);
  }

  return vars;
}

// Resolve two clauses on a variable
function resolve(c1: Clause, c2: Clause, variable: string): Clause | null {
  // Check that c1 has one polarity and c2 has the other
  const c1HasPos = c1.some(l => l.polarity === 'positive' && l.name === variable);
  const c1HasNeg = c1.some(l => l.polarity === 'negative' && l.name === variable);
  const c2HasPos = c2.some(l => l.polarity === 'positive' && l.name === variable);
  const c2HasNeg = c2.some(l => l.polarity === 'negative' && l.name === variable);

  // Must have opposite polarities
  if (!((c1HasPos && c2HasNeg) || (c1HasNeg && c2HasPos))) {
    return null;
  }

  // Build resolvent: all literals except the resolved variable
  const resolvent: Clause = [];
  for (const lit of c1) {
    if (lit.name !== variable) {
      resolvent.push(lit);
    }
  }
  for (const lit of c2) {
    if (lit.name !== variable) {
      resolvent.push(lit);
    }
  }

  return normalizeClause(resolvent);
}

/**
 * Resolution-based SAT solver with step-by-step trace
 *
 * Uses a simple strategy:
 * 1. Try to resolve all pairs of clauses
 * 2. Add new non-tautological, non-duplicate resolvents
 * 3. Stop when empty clause found (UNSAT) or no new clauses (SAT)
 */
export function solveWithResolution(cnf: CNF): ResolutionResult {
  let trace = createTrace<ResolutionState>();
  const clauses: Clause[] = cnf.map(normalizeClause);
  const seenKeys = new Set<string>(clauses.map(clauseKey));
  const proofParents = new Map<number, [number, number, string]>();

  // Initial state
  trace = addStep(
    trace,
    `Starting resolution with ${clauses.length} clauses`,
    {
      clauses: [...clauses],
      resolvingPair: null,
      resolvingVariable: null,
      resolvent: null,
      emptyClauseFound: false,
      proofParents: new Map(proofParents),
    }
  );

  // Check for empty clause in input
  for (let i = 0; i < clauses.length; i++) {
    if (clauses[i].length === 0) {
      trace = addStep(
        trace,
        'Empty clause found in input - UNSAT',
        {
          clauses: [...clauses],
          resolvingPair: null,
          resolvingVariable: null,
          resolvent: null,
          emptyClauseFound: true,
          proofParents: new Map(proofParents),
        },
        { clauses: [i] }
      );
      return { satisfiable: false, trace, proofParents };
    }
  }

  // Resolution loop
  let newClausesAdded = true;
  let iterations = 0;
  const maxIterations = 1000; // Safety limit

  while (newClausesAdded && iterations < maxIterations) {
    newClausesAdded = false;
    iterations++;

    // Try all pairs
    const n = clauses.length;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const c1 = clauses[i];
        const c2 = clauses[j];

        // Find variables we can resolve on
        const resolvingVars = findResolvingVars(c1, c2);

        for (const variable of resolvingVars) {
          const resolvent = resolve(c1, c2, variable);

          if (resolvent === null) continue;

          // Skip tautologies
          if (isTautology(resolvent)) continue;

          const key = clauseKey(resolvent);

          // Skip duplicates
          if (seenKeys.has(key)) continue;

          // Add the resolvent
          seenKeys.add(key);
          const resolventIdx = clauses.length;
          clauses.push(resolvent);
          proofParents.set(resolventIdx, [i, j, variable]);
          newClausesAdded = true;

          // Check for empty clause
          if (resolvent.length === 0) {
            trace = addStep(
              trace,
              `Resolved ${clauseStr(c1)} with ${clauseStr(c2)} on ${variable} -> [] (empty clause!)`,
              {
                clauses: [...clauses],
                resolvingPair: [i, j],
                resolvingVariable: variable,
                resolvent: [...resolvent],
                emptyClauseFound: true,
                proofParents: new Map(proofParents),
              },
              { clauses: [i, j, resolventIdx] }
            );
            return { satisfiable: false, trace, proofParents };
          }

          trace = addStep(
            trace,
            `Resolve [${i}] ${clauseStr(c1)} + [${j}] ${clauseStr(c2)} on ${variable} -> [${resolventIdx}] ${clauseStr(resolvent)}`,
            {
              clauses: [...clauses],
              resolvingPair: [i, j],
              resolvingVariable: variable,
              resolvent: [...resolvent],
              emptyClauseFound: false,
              proofParents: new Map(proofParents),
            },
            { clauses: [i, j, resolventIdx] }
          );
        }
      }
    }
  }

  // Saturation reached - SAT
  trace = addStep(
    trace,
    `Resolution saturated with ${clauses.length} clauses - SAT`,
    {
      clauses: [...clauses],
      resolvingPair: null,
      resolvingVariable: null,
      resolvent: null,
      emptyClauseFound: false,
      proofParents: new Map(proofParents),
    }
  );

  return { satisfiable: true, trace, proofParents };
}
