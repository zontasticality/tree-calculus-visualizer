// Svelte context for node/edge callbacks
import { setContext, getContext } from 'svelte';
import type { ViewType } from '$lib/nodes/types';

export interface NodeCallbacks {
  onViewChange: (nodeId: string, view: ViewType) => void;
  onExpand: (nodeId: string) => void;
  onTraceStep: (nodeId: string, stepIndex: number) => void;
  onEdgeTraceStep: (edgeId: string, stepIndex: number) => void;
  onEdgeSelect: (edgeId: string | null) => void;
  onEdgeExpand: (edgeId: string) => void;
}

const NODE_CALLBACKS_KEY = Symbol('node-callbacks');

export function setNodeCallbacks(callbacks: NodeCallbacks) {
  setContext(NODE_CALLBACKS_KEY, callbacks);
}

export function getNodeCallbacks(): NodeCallbacks {
  return getContext<NodeCallbacks>(NODE_CALLBACKS_KEY);
}
