// DPLL SAT solver
// Backtracking search with unit propagation and pure literal elimination

import type { CNF, Clause, Literal } from '$lib/ast/horn';
import type { AlgorithmTrace } from '../trace';
import { createTrace, addStep } from '../trace';

// DPLL trace state
export interface DPLLState {
  // Current simplified clauses
  clauses: Clause[];
  // Current variable assignment
  assignment: Map<string, boolean>;
  // Decision stack for backtracking
  decisionStack: { variable: string; value: boolean; level: number; isDecision: boolean }[];
  // Variables assigned by unit propagation in current step
  unitPropagations: string[];
  // Whether a conflict was found
  conflict: boolean;
  // Final result (null if still searching)
  satisfiable: boolean | null;
}

export interface DPLLResult {
  satisfiable: boolean;
  trace: AlgorithmTrace<DPLLState>;
  assignment?: Map<string, boolean>;
}

// Get all variables in a CNF
function getVariables(cnf: CNF): Set<string> {
  const vars = new Set<string>();
  for (const clause of cnf) {
    for (const lit of clause) {
      vars.add(lit.name);
    }
  }
  return vars;
}

// Evaluate a literal under an assignment
function evalLiteral(lit: Literal, assignment: Map<string, boolean>): boolean | null {
  const value = assignment.get(lit.name);
  if (value === undefined) return null;
  return lit.polarity === 'positive' ? value : !value;
}

// Simplify CNF under partial assignment
// Returns: simplified clauses, or null if conflict (empty clause found)
function simplify(cnf: CNF, assignment: Map<string, boolean>): Clause[] | null {
  const result: Clause[] = [];

  for (const clause of cnf) {
    let satisfied = false;
    const remaining: Literal[] = [];

    for (const lit of clause) {
      const value = evalLiteral(lit, assignment);
      if (value === true) {
        satisfied = true;
        break;
      } else if (value === null) {
        remaining.push(lit);
      }
      // value === false: literal is false, skip it
    }

    if (!satisfied) {
      if (remaining.length === 0) {
        return null; // Empty clause = conflict
      }
      result.push(remaining);
    }
  }

  return result;
}

// Find unit clauses (clauses with exactly one unassigned literal)
function findUnitClauses(clauses: Clause[]): Literal[] {
  const units: Literal[] = [];
  for (const clause of clauses) {
    if (clause.length === 1) {
      units.push(clause[0]);
    }
  }
  return units;
}

// Find pure literals (variables that appear with only one polarity)
function findPureLiterals(clauses: Clause[], assignment: Map<string, boolean>): Literal[] {
  const positive = new Set<string>();
  const negative = new Set<string>();

  for (const clause of clauses) {
    for (const lit of clause) {
      if (!assignment.has(lit.name)) {
        if (lit.polarity === 'positive') {
          positive.add(lit.name);
        } else {
          negative.add(lit.name);
        }
      }
    }
  }

  const pures: Literal[] = [];
  for (const name of positive) {
    if (!negative.has(name)) {
      pures.push({ polarity: 'positive', name });
    }
  }
  for (const name of negative) {
    if (!positive.has(name)) {
      pures.push({ polarity: 'negative', name });
    }
  }

  return pures;
}

// Choose an unassigned variable (heuristic: first unassigned)
function chooseVariable(clauses: Clause[], assignment: Map<string, boolean>): string | null {
  for (const clause of clauses) {
    for (const lit of clause) {
      if (!assignment.has(lit.name)) {
        return lit.name;
      }
    }
  }
  return null;
}

// Format clause for display
function clauseStr(clause: Clause): string {
  if (clause.length === 0) return '[]';
  return clause.map(l => `${l.polarity === 'negative' ? '~' : ''}${l.name}`).join(' | ');
}

// Format assignment for display
function assignmentStr(assignment: Map<string, boolean>): string {
  if (assignment.size === 0) return '{}';
  const entries = [...assignment.entries()]
    .map(([k, v]) => `${k}=${v ? 'T' : 'F'}`)
    .join(', ');
  return `{${entries}}`;
}

/**
 * DPLL algorithm with step-by-step trace
 *
 * 1. Unit propagation: assign unit clause literals
 * 2. Pure literal elimination: assign pure literals
 * 3. If no clauses remain: SAT
 * 4. If empty clause: conflict, backtrack
 * 5. Choose a variable and branch (try true, then false)
 */
export function solveWithDPLL(cnf: CNF): DPLLResult {
  let trace = createTrace<DPLLState>();
  const allVars = getVariables(cnf);

  // Initial state
  trace = addStep(
    trace,
    `Starting DPLL with ${cnf.length} clauses, ${allVars.size} variables`,
    {
      clauses: [...cnf],
      assignment: new Map(),
      decisionStack: [],
      unitPropagations: [],
      conflict: false,
      satisfiable: null,
    }
  );

  // Recursive DPLL implementation
  function dpll(
    clauses: Clause[],
    assignment: Map<string, boolean>,
    decisionStack: { variable: string; value: boolean; level: number; isDecision: boolean }[],
    level: number
  ): boolean {
    // Unit propagation loop
    let propagated = true;
    while (propagated) {
      propagated = false;

      // Unit propagation
      const units = findUnitClauses(clauses);
      if (units.length > 0) {
        const propagations: string[] = [];

        for (const unit of units) {
          if (!assignment.has(unit.name)) {
            const value = unit.polarity === 'positive';
            assignment.set(unit.name, value);
            decisionStack.push({ variable: unit.name, value, level, isDecision: false });
            propagations.push(`${unit.name}=${value ? 'T' : 'F'}`);
            propagated = true;
          }
        }

        if (propagations.length > 0) {
          const simplified = simplify(cnf, assignment);
          if (simplified === null) {
            trace = addStep(
              trace,
              `Unit propagation: ${propagations.join(', ')} -> CONFLICT`,
              {
                clauses: [],
                assignment: new Map(assignment),
                decisionStack: [...decisionStack],
                unitPropagations: propagations,
                conflict: true,
                satisfiable: null,
              }
            );
            return false;
          }

          clauses = simplified;
          trace = addStep(
            trace,
            `Unit propagation: ${propagations.join(', ')}`,
            {
              clauses: [...clauses],
              assignment: new Map(assignment),
              decisionStack: [...decisionStack],
              unitPropagations: propagations,
              conflict: false,
              satisfiable: null,
            }
          );
        }
      }

      // Pure literal elimination
      const pures = findPureLiterals(clauses, assignment);
      if (pures.length > 0) {
        const eliminations: string[] = [];

        for (const pure of pures) {
          if (!assignment.has(pure.name)) {
            const value = pure.polarity === 'positive';
            assignment.set(pure.name, value);
            decisionStack.push({ variable: pure.name, value, level, isDecision: false });
            eliminations.push(`${pure.name}=${value ? 'T' : 'F'}`);
            propagated = true;
          }
        }

        if (eliminations.length > 0) {
          const simplified = simplify(cnf, assignment);
          if (simplified === null) {
            // This shouldn't happen with pure literals, but handle it
            return false;
          }

          clauses = simplified;
          trace = addStep(
            trace,
            `Pure literal elimination: ${eliminations.join(', ')}`,
            {
              clauses: [...clauses],
              assignment: new Map(assignment),
              decisionStack: [...decisionStack],
              unitPropagations: [],
              conflict: false,
              satisfiable: null,
            }
          );
        }
      }
    }

    // Base cases
    if (clauses.length === 0) {
      trace = addStep(
        trace,
        `All clauses satisfied - SAT with ${assignmentStr(assignment)}`,
        {
          clauses: [],
          assignment: new Map(assignment),
          decisionStack: [...decisionStack],
          unitPropagations: [],
          conflict: false,
          satisfiable: true,
        }
      );
      return true;
    }

    // Check for empty clause (should have been caught above, but safety check)
    for (const clause of clauses) {
      if (clause.length === 0) {
        return false;
      }
    }

    // Choose a variable to branch on
    const variable = chooseVariable(clauses, assignment);
    if (variable === null) {
      // All variables assigned but clauses remain - shouldn't happen
      return false;
    }

    // Try true first
    trace = addStep(
      trace,
      `Decision: ${variable} = T (level ${level + 1})`,
      {
        clauses: [...clauses],
        assignment: new Map(assignment),
        decisionStack: [...decisionStack, { variable, value: true, level: level + 1, isDecision: true }],
        unitPropagations: [],
        conflict: false,
        satisfiable: null,
      }
    );

    const assignTrue = new Map(assignment);
    assignTrue.set(variable, true);
    const stackTrue = [...decisionStack, { variable, value: true, level: level + 1, isDecision: true }];

    const simplifiedTrue = simplify(cnf, assignTrue);
    if (simplifiedTrue !== null && dpll(simplifiedTrue, assignTrue, stackTrue, level + 1)) {
      return true;
    }

    // Backtrack and try false
    trace = addStep(
      trace,
      `Backtrack: ${variable} = F (level ${level + 1})`,
      {
        clauses: [...clauses],
        assignment: new Map(assignment),
        decisionStack: [...decisionStack, { variable, value: false, level: level + 1, isDecision: true }],
        unitPropagations: [],
        conflict: false,
        satisfiable: null,
      }
    );

    const assignFalse = new Map(assignment);
    assignFalse.set(variable, false);
    const stackFalse = [...decisionStack, { variable, value: false, level: level + 1, isDecision: true }];

    const simplifiedFalse = simplify(cnf, assignFalse);
    if (simplifiedFalse !== null && dpll(simplifiedFalse, assignFalse, stackFalse, level + 1)) {
      return true;
    }

    // Both branches failed
    trace = addStep(
      trace,
      `Both branches failed for ${variable} - backtracking`,
      {
        clauses: [...clauses],
        assignment: new Map(assignment),
        decisionStack: [...decisionStack],
        unitPropagations: [],
        conflict: true,
        satisfiable: null,
      }
    );

    return false;
  }

  // Run DPLL
  const simplified = simplify(cnf, new Map());
  if (simplified === null) {
    trace = addStep(
      trace,
      'Empty clause in input - UNSAT',
      {
        clauses: [],
        assignment: new Map(),
        decisionStack: [],
        unitPropagations: [],
        conflict: true,
        satisfiable: false,
      }
    );
    return { satisfiable: false, trace };
  }

  const assignment = new Map<string, boolean>();
  const satisfiable = dpll(simplified, assignment, [], 0);

  if (!satisfiable) {
    trace = addStep(
      trace,
      'DPLL complete: UNSATISFIABLE',
      {
        clauses: [],
        assignment: new Map(),
        decisionStack: [],
        unitPropagations: [],
        conflict: true,
        satisfiable: false,
      }
    );
  }

  return {
    satisfiable,
    trace,
    assignment: satisfiable ? assignment : undefined,
  };
}
