// Node types for the transformation graph

import type { Prop } from '$lib/ast/propositional';
import type { HornFormula, CNF } from '$lib/ast/horn';
import type { AlgorithmTrace } from '$lib/transforms/trace';

// All supported node kinds
export type NodeKind = 'formula' | 'cnf';

// View types per node kind
export type FormulaView = 'latex' | 'ast-tree' | 'type-annotation';
export type CNFView = 'clause-list' | 'factor-graph';

export type ViewType = FormulaView | CNFView;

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
  trace?: AlgorithmTrace<HornSATState>; // For animated solving
  onTraceStep?: TraceStepCallback;
}

// HornSAT solver state for animation
export interface HornSATState {
  satisfied: Set<string>;
  firedRules: number[];
  goalReached: boolean;
}

// Discriminated union of all node data types
export type NodeData = FormulaNodeData | CNFNodeData;

// Helper type guards
export function isFormulaNode(data: NodeData): data is FormulaNodeData {
  return data.kind === 'formula';
}

export function isCNFNode(data: NodeData): data is CNFNodeData {
  return data.kind === 'cnf';
}

// Get available views for a node kind
export function getViewsForKind(kind: NodeKind): ViewType[] {
  switch (kind) {
    case 'formula':
      return ['latex', 'ast-tree', 'type-annotation'];
    case 'cnf':
      return ['clause-list', 'factor-graph'];
  }
}
