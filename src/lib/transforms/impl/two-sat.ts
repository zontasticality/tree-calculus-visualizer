// 2-SAT Solver using Implication Graph and SCC
// Polynomial-time algorithm for 2-CNF formulas

import type { CNF, Clause, Literal } from '$lib/ast/horn';
import type { AlgorithmTrace } from '../trace';
import { createTrace, addStep } from '../trace';

// 2-SAT trace state
export interface TwoSATState {
  // Implication graph representation
  implicationGraph: {
    nodes: string[];  // All literals (x and ~x for each variable)
    edges: { from: string; to: string }[];
  };
  // Strongly connected components (ordered by reverse topological order)
  sccs: string[][];
  // Current SCC being processed
  currentSCC: number;
  // Variable assignment
  assignment: Map<string, boolean>;
  // Whether a contradiction was found (x and ~x in same SCC)
  contradiction: boolean;
  // Final result
  satisfiable: boolean | null;
}

export interface TwoSATResult {
  satisfiable: boolean;
  trace: AlgorithmTrace<TwoSATState>;
  assignment?: Map<string, boolean>;
}

// Check if a CNF is in 2-CNF form (each clause has at most 2 literals)
export function is2CNF(cnf: CNF): boolean {
  return cnf.every(clause => clause.length <= 2);
}

// Get literal string representation
function litStr(lit: Literal): string {
  return lit.polarity === 'negative' ? `~${lit.name}` : lit.name;
}

// Get negation of a literal string
function negateLitStr(s: string): string {
  if (s.startsWith('~')) return s.slice(1);
  return `~${s}`;
}

// Parse literal string back to polarity and name
function parseLitStr(s: string): { positive: boolean; name: string } {
  if (s.startsWith('~')) {
    return { positive: false, name: s.slice(1) };
  }
  return { positive: true, name: s };
}

/**
 * Build implication graph from 2-CNF
 *
 * For each clause (a ∨ b):
 * - Add edge ~a → b (if a is false, b must be true)
 * - Add edge ~b → a (if b is false, a must be true)
 *
 * Unit clauses (a) become:
 * - Add edge ~a → a (forcing a to be true)
 */
function buildImplicationGraph(cnf: CNF): { nodes: string[]; edges: { from: string; to: string }[] } {
  const nodeSet = new Set<string>();
  const edges: { from: string; to: string }[] = [];

  // Collect all variables and add both polarities
  for (const clause of cnf) {
    for (const lit of clause) {
      nodeSet.add(lit.name);
      nodeSet.add(`~${lit.name}`);
    }
  }

  // Build edges from clauses
  for (const clause of cnf) {
    if (clause.length === 0) {
      // Empty clause - contradiction
      continue;
    } else if (clause.length === 1) {
      // Unit clause: a means ~a → a
      const lit = litStr(clause[0]);
      edges.push({ from: negateLitStr(lit), to: lit });
    } else if (clause.length === 2) {
      // Binary clause: (a ∨ b) means ~a → b and ~b → a
      const a = litStr(clause[0]);
      const b = litStr(clause[1]);
      edges.push({ from: negateLitStr(a), to: b });
      edges.push({ from: negateLitStr(b), to: a });
    }
    // Clauses with more than 2 literals are not handled (not 2-SAT)
  }

  return {
    nodes: [...nodeSet].sort(),
    edges
  };
}

/**
 * Find strongly connected components using Kosaraju's algorithm
 * Returns SCCs in reverse topological order (later SCCs come first)
 */
function findSCCs(nodes: string[], edges: { from: string; to: string }[]): string[][] {
  // Build adjacency lists
  const adj = new Map<string, string[]>();
  const radj = new Map<string, string[]>(); // Reverse graph

  for (const node of nodes) {
    adj.set(node, []);
    radj.set(node, []);
  }

  for (const edge of edges) {
    adj.get(edge.from)?.push(edge.to);
    radj.get(edge.to)?.push(edge.from);
  }

  // First DFS to get finishing times
  const visited = new Set<string>();
  const finishOrder: string[] = [];

  function dfs1(node: string) {
    if (visited.has(node)) return;
    visited.add(node);
    for (const neighbor of adj.get(node) ?? []) {
      dfs1(neighbor);
    }
    finishOrder.push(node);
  }

  for (const node of nodes) {
    dfs1(node);
  }

  // Second DFS on reverse graph in reverse finish order
  visited.clear();
  const sccs: string[][] = [];

  function dfs2(node: string, scc: string[]) {
    if (visited.has(node)) return;
    visited.add(node);
    scc.push(node);
    for (const neighbor of radj.get(node) ?? []) {
      dfs2(neighbor, scc);
    }
  }

  // Process in reverse finish order (gives reverse topological order of SCCs)
  for (let i = finishOrder.length - 1; i >= 0; i--) {
    const node = finishOrder[i];
    if (!visited.has(node)) {
      const scc: string[] = [];
      dfs2(node, scc);
      sccs.push(scc);
    }
  }

  return sccs;
}

/**
 * 2-SAT Solver using implication graph
 *
 * Algorithm:
 * 1. Build implication graph from 2-CNF
 * 2. Find strongly connected components (SCCs)
 * 3. Check: if x and ~x are in the same SCC, UNSAT
 * 4. Assign values: process SCCs in reverse topological order
 *    - If x is unassigned, assign false; if ~x is unassigned, assign true
 */
export function solveWith2SAT(cnf: CNF): TwoSATResult {
  let trace = createTrace<TwoSATState>();

  // Check for 2-CNF
  if (!is2CNF(cnf)) {
    trace = addStep(trace, 'Not a 2-CNF formula', {
      implicationGraph: { nodes: [], edges: [] },
      sccs: [],
      currentSCC: -1,
      assignment: new Map(),
      contradiction: false,
      satisfiable: null,
    });
    return { satisfiable: false, trace };
  }

  // Check for empty clause
  if (cnf.some(c => c.length === 0)) {
    trace = addStep(trace, 'Empty clause found - UNSAT', {
      implicationGraph: { nodes: [], edges: [] },
      sccs: [],
      currentSCC: -1,
      assignment: new Map(),
      contradiction: true,
      satisfiable: false,
    });
    return { satisfiable: false, trace };
  }

  // Build implication graph
  const graph = buildImplicationGraph(cnf);

  trace = addStep(trace, `Built implication graph: ${graph.nodes.length} nodes, ${graph.edges.length} edges`, {
    implicationGraph: graph,
    sccs: [],
    currentSCC: -1,
    assignment: new Map(),
    contradiction: false,
    satisfiable: null,
  });

  // Find SCCs
  const sccs = findSCCs(graph.nodes, graph.edges);

  trace = addStep(trace, `Found ${sccs.length} strongly connected components`, {
    implicationGraph: graph,
    sccs: sccs,
    currentSCC: -1,
    assignment: new Map(),
    contradiction: false,
    satisfiable: null,
  });

  // Check for contradiction: x and ~x in same SCC
  for (let i = 0; i < sccs.length; i++) {
    const scc = sccs[i];
    const sccSet = new Set(scc);

    for (const lit of scc) {
      const negated = negateLitStr(lit);
      if (sccSet.has(negated)) {
        trace = addStep(trace, `Contradiction: ${lit} and ${negated} in same SCC`, {
          implicationGraph: graph,
          sccs: sccs,
          currentSCC: i,
          assignment: new Map(),
          contradiction: true,
          satisfiable: false,
        });
        return { satisfiable: false, trace };
      }
    }
  }

  // Assign values by processing SCCs in order (reverse topological)
  const assignment = new Map<string, boolean>();
  const assignedLiterals = new Set<string>();

  for (let i = 0; i < sccs.length; i++) {
    const scc = sccs[i];

    for (const lit of scc) {
      if (!assignedLiterals.has(lit)) {
        // Assign this literal to false
        // (Since we process in reverse topological order, the first occurrence wins)
        const parsed = parseLitStr(lit);
        const value = !parsed.positive; // If lit is ~x, assign x=true; if lit is x, assign x=false

        if (!assignment.has(parsed.name)) {
          assignment.set(parsed.name, value);
          assignedLiterals.add(lit);
          assignedLiterals.add(negateLitStr(lit));
        }
      }
    }

    trace = addStep(trace, `Processed SCC ${i}: assigned values`, {
      implicationGraph: graph,
      sccs: sccs,
      currentSCC: i,
      assignment: new Map(assignment),
      contradiction: false,
      satisfiable: null,
    });
  }

  // Final result
  trace = addStep(trace, `2-SAT solved: SATISFIABLE`, {
    implicationGraph: graph,
    sccs: sccs,
    currentSCC: sccs.length,
    assignment: new Map(assignment),
    contradiction: false,
    satisfiable: true,
  });

  return { satisfiable: true, trace, assignment };
}
