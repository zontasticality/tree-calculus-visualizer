// View registry - maps node kinds to available views

import type { NodeKind, ViewType, FormulaView, CNFView } from '$lib/nodes/types';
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
];

export const cnfViews: ViewDefinition[] = [
  { id: 'clause-list', label: 'Clauses', icon: '≡' },
  { id: 'factor-graph', label: 'Graph', icon: '◎' },
];

export function getViewsForKind(kind: NodeKind): ViewDefinition[] {
  switch (kind) {
    case 'formula':
      return formulaViews;
    case 'cnf':
      return cnfViews;
  }
}

export function getViewLabel(viewId: ViewType): string {
  const allViews = [...formulaViews, ...cnfViews];
  return allViews.find(v => v.id === viewId)?.label ?? viewId;
}
