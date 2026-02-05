export type NodeKind = 'variable' | 'junction' | 'bottom';
export type NodeState = 'neutral' | 'active' | 'satisfied';
export type EdgeState = 'neutral' | 'active' | 'satisfied';

export interface GraphNode {
  id: string;
  kind: NodeKind;
  label: string;
  state: NodeState;
  initialFact?: boolean;
  // d3 simulation fields
  x?: number;
  y?: number;
  vx?: number;
  vy?: number;
  fx?: number | null;
  fy?: number | null;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  state: EdgeState;
}

export interface HypergraphData {
  nodes: GraphNode[];
  edges: GraphEdge[];
}
