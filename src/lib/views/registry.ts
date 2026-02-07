// View registry - maps node kinds to available views

import type { NodeKind, ViewType, FormulaView, CNFView, CombinatorView, CNFSolverType } from '$lib/nodes/types';
import type { Component } from 'svelte';

export interface ViewDefinition {
  id: ViewType;
  label: string;
  icon: string;
}

export interface ViewFilterOptions {
  solverType?: CNFSolverType;
  hasHornFormula?: boolean;
}

// View definitions per node kind
export const formulaViews: ViewDefinition[] = [
  { id: 'latex', label: 'LaTeX', icon: '∑' },
  { id: 'ast-tree', label: 'AST', icon: '🌲' },
  { id: 'type-annotation', label: 'Type', icon: 'τ' },
  { id: 'truth-table', label: 'Truth', icon: '⊤' },
];

export const cnfViews: ViewDefinition[] = [
  { id: 'clause-list', label: 'Clauses', icon: '≡' },
  { id: 'factor-graph', label: 'Graph', icon: '◎' },
  { id: 'resolution-dag', label: 'Proof', icon: '⊢' },
  { id: 'assignment', label: 'Assign', icon: '=' },
  { id: 'implication-graph', label: 'Impl', icon: '→' },
];

export const combinatorViews: ViewDefinition[] = [
  { id: 'term', label: 'Term', icon: 'λ' },
  { id: 'reduction', label: 'Reduce', icon: '→' },
  { id: 'type-derivation', label: 'Type', icon: 'τ' },
];

// CNF views filtered by solver type
const cnfViewsBySolver: Record<CNFSolverType, CNFView[]> = {
  hornsat: ['clause-list', 'factor-graph'],
  resolution: ['clause-list', 'resolution-dag'],
  dpll: ['clause-list', 'assignment'],
  '2sat': ['clause-list', 'implication-graph'],
};

export function getViewsForKind(kind: NodeKind, options?: ViewFilterOptions): ViewDefinition[] {
  switch (kind) {
    case 'formula':
      return formulaViews;
    case 'cnf': {
      if (options?.solverType) {
        const allowedIds = cnfViewsBySolver[options.solverType];
        return cnfViews.filter(v => allowedIds.includes(v.id as CNFView));
      }
      // No solver: show clause-list, and factor-graph only if Horn formula present
      if (options && !options.solverType) {
        const ids: CNFView[] = ['clause-list'];
        if (options.hasHornFormula) ids.push('factor-graph');
        return cnfViews.filter(v => ids.includes(v.id as CNFView));
      }
      return cnfViews;
    }
    case 'combinator':
      return combinatorViews;
  }
}

export function getViewLabel(viewId: ViewType): string {
  const allViews = [...formulaViews, ...cnfViews, ...combinatorViews];
  return allViews.find(v => v.id === viewId)?.label ?? viewId;
}
