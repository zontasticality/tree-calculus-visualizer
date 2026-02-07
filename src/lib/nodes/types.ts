// Node types for the transformation graph

import type { Prop } from '$lib/ast/propositional';
import type { HornFormula, CNF, Clause } from '$lib/ast/horn';
import type { CombTerm, ReductionStep } from '$lib/ast/combinator';
import type { AlgorithmTrace } from '$lib/transforms/trace';

// All supported node kinds
export type NodeKind = 'formula' | 'cnf' | 'combinator';

// View types per node kind
export type FormulaView = 'latex' | 'ast-tree' | 'type-annotation' | 'truth-table';
export type CNFView = 'clause-list' | 'factor-graph' | 'resolution-dag' | 'assignment' | 'implication-graph';
export type CombinatorView = 'term' | 'reduction' | 'type-derivation';

export type ViewType = FormulaView | CNFView | CombinatorView;

// Callback types for node interactions
export type ViewChangeCallback = (nodeId: string, view: ViewType) => void;
export type ExpandCallback = (nodeId: string) => void;
export type TraceStepCallback = (nodeId: string, stepIndex: number) => void;

// Base node data shared by all nodes
// We use index signature to satisfy SvelteFlow's Record<string, unknown> requirement
interface BaseNodeData {
  [key: string]: unknown;
  id: string;
  label: string;
  expanded?: boolean;
  focused?: boolean;
  // Callbacks passed through data for SvelteFlow
  onViewChange?: ViewChangeCallback;
  onExpand?: ExpandCallback;
}

// Formula node: holds a propositional logic formula
export interface FormulaNodeData extends BaseNodeData {
  kind: 'formula';
  formula: Prop;
  activeView: FormulaView;
  inputText: string; // Original input text for editing
}

// CNF node: holds a CNF formula (can be Horn or general CNF)
export interface CNFNodeData extends BaseNodeData {
  kind: 'cnf';
  cnf: CNF;
  hornFormula?: HornFormula; // Present if CNF is Horn
  activeView: CNFView;
  trace?: AlgorithmTrace<HornSATState | ResolutionState | DPLLState | TwoSATState>; // For animated solving
  onTraceStep?: TraceStepCallback;
}

// Resolution solver state for animation
export interface ResolutionState {
  clauses: Clause[];
  resolvingPair: [number, number] | null;
  resolvingVariable: string | null;
  resolvent: Clause | null;
  emptyClauseFound: boolean;
  proofParents: Map<number, [number, number, string]>;
}

// DPLL solver state for animation
export interface DPLLState {
  clauses: Clause[];
  assignment: Map<string, boolean>;
  decisionStack: { variable: string; value: boolean; level: number }[];
  unitPropagations: string[];
  conflict: boolean;
  satisfiable: boolean | null;
}

// HornSAT solver state for animation
export interface HornSATState {
  satisfied: Set<string>;
  firedRules: number[];
  goalReached: boolean;
}

// 2-SAT solver state for animation
export interface TwoSATState {
  implicationGraph: {
    nodes: string[];
    edges: { from: string; to: string }[];
  };
  sccs: string[][];
  currentSCC: number;
  assignment: Map<string, boolean>;
  contradiction: boolean;
  satisfiable: boolean | null;
}

// Combinator reduction state for animation
export interface CombinatorReductionState {
  term: CombTerm;
  steps: ReductionStep[];
  currentStepIndex: number;
  normalForm: boolean;
}

// Combinator node: holds a combinatory logic term
export interface CombinatorNodeData extends BaseNodeData {
  kind: 'combinator';
  term: CombTerm;
  activeView: CombinatorView;
  trace?: AlgorithmTrace<CombinatorReductionState>;
  onTraceStep?: TraceStepCallback;
}

// Discriminated union of all node data types
export type NodeData = FormulaNodeData | CNFNodeData | CombinatorNodeData;

// Helper type guards
export function isFormulaNode(data: NodeData): data is FormulaNodeData {
  return data.kind === 'formula';
}

export function isCNFNode(data: NodeData): data is CNFNodeData {
  return data.kind === 'cnf';
}

export function isCombinatorNode(data: NodeData): data is CombinatorNodeData {
  return data.kind === 'combinator';
}

// Get available views for a node kind
export function getViewsForKind(kind: NodeKind): ViewType[] {
  switch (kind) {
    case 'formula':
      return ['latex', 'ast-tree', 'type-annotation', 'truth-table'];
    case 'cnf':
      return ['clause-list', 'factor-graph', 'resolution-dag', 'assignment', 'implication-graph'];
    case 'combinator':
      return ['term', 'reduction', 'type-derivation'];
  }
}
