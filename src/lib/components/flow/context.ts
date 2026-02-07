// Svelte context for node callbacks - replaces callback injection through node data
import { setContext, getContext } from 'svelte';
import type { ViewType } from '$lib/nodes/types';

export interface NodeCallbacks {
  onViewChange: (nodeId: string, view: ViewType) => void;
  onExpand: (nodeId: string) => void;
  onTraceStep: (nodeId: string, stepIndex: number) => void;
}

const NODE_CALLBACKS_KEY = Symbol('node-callbacks');

export function setNodeCallbacks(callbacks: NodeCallbacks) {
  setContext(NODE_CALLBACKS_KEY, callbacks);
}

export function getNodeCallbacks(): NodeCallbacks {
  return getContext<NodeCallbacks>(NODE_CALLBACKS_KEY);
}
