// Transform system types

import type { NodeData, NodeKind } from '$lib/nodes/types';
import type { AlgorithmTrace } from './trace';

// All available transform types
export type TransformType =
  | 'to-cnf'      // formula → cnf (manual parsing, not Tseitin yet)
  | 'hornsat';    // cnf (Horn) → cnf with trace

// Transform mode: discrete = instant, animated = has trace
export type TransformMode = 'discrete' | 'animated';

// Result of a transform
export interface TransformResult<T extends NodeData = NodeData> {
  outputData: T;
  trace?: AlgorithmTrace<unknown>;
}

// Transform definition
export interface TransformDefinition {
  type: TransformType;
  label: string;
  description: string;
  inputKind: NodeKind;
  outputKind: NodeKind;
  mode: TransformMode;
  // Returns undefined if transform is not applicable to this data
  isApplicable: (data: NodeData) => boolean;
  execute: (data: NodeData) => TransformResult | undefined;
}
