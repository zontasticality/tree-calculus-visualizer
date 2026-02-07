// Edge view registry - maps transform types to available edge views

import type { TransformType } from '$lib/transforms/types';

export type EdgeViewType = 'steps' | 'graph' | 'proof' | 'assignment' | 'clauses';

export interface EdgeViewDefinition {
  id: EdgeViewType;
  label: string;
  icon: string;
}

const allEdgeViews: Record<EdgeViewType, EdgeViewDefinition> = {
  steps: { id: 'steps', label: 'Steps', icon: '#' },
  graph: { id: 'graph', label: 'Graph', icon: '◎' },
  clauses: { id: 'clauses', label: 'Clauses', icon: '≡' },
  proof: { id: 'proof', label: 'Proof', icon: '⊢' },
  assignment: { id: 'assignment', label: 'Assign', icon: '=' },
};

const edgeViewsByTransform: Record<TransformType, EdgeViewType[]> = {
  'to-cnf': ['steps'],
  'tseitin': ['steps'],
  'hornsat': ['graph', 'clauses', 'steps'],
  'resolution': ['proof', 'steps'],
  'dpll': ['assignment', 'steps'],
  'two-sat': ['graph', 'steps'],
  'bracket-abstraction': ['steps'],
  'reduce': ['steps'],
};

export function getEdgeViewsForTransform(transformType: TransformType): EdgeViewDefinition[] {
  const viewIds = edgeViewsByTransform[transformType] ?? ['steps'];
  return viewIds.map(id => allEdgeViews[id]);
}
