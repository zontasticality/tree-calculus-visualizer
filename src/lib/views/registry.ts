// View registry - maps node kinds to available views

import type { NodeKind, ViewType, FormulaView, CNFView, CombinatorView } from '$lib/nodes/types';
import type { Component } from 'svelte';

export interface ViewDefinition {
  id: ViewType;
  label: string;
  icon: string;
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

export function getViewsForKind(kind: NodeKind): ViewDefinition[] {
  switch (kind) {
    case 'formula':
      return formulaViews;
    case 'cnf':
      return cnfViews;
    case 'combinator':
      return combinatorViews;
  }
}

export function getViewLabel(viewId: ViewType): string {
  const allViews = [...formulaViews, ...cnfViews, ...combinatorViews];
  return allViews.find(v => v.id === viewId)?.label ?? viewId;
}
