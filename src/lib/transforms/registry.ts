// Transform registry - maps node kinds to available transforms

import type { NodeData, CNFNodeData } from '$lib/nodes/types';
import type { TransformDefinition, TransformResult } from './types';
import { isHornFormula, isCNF } from '$lib/ast/horn';
import { solveHornSATWithTrace } from './impl/hornsat';

// Convert formula to CNF (simple: assumes already in CNF form)
const toCNFTransform: TransformDefinition = {
  type: 'to-cnf',
  label: 'To CNF',
  description: 'Convert formula to CNF (must already be in CNF form)',
  inputKind: 'formula',
  outputKind: 'cnf',
  mode: 'discrete',
  isApplicable: (data) => {
    if (data.kind !== 'formula') return false;
    const result = isCNF(data.formula);
    return result.ok;
  },
  execute: (data): TransformResult<CNFNodeData> | undefined => {
    if (data.kind !== 'formula') return undefined;
    const cnfResult = isCNF(data.formula);
    if (!cnfResult.ok) return undefined;

    const hornResult = isHornFormula(data.formula);

    return {
      outputData: {
        id: `cnf-${Date.now()}`,
        kind: 'cnf',
        label: 'CNF',
        cnf: cnfResult.value,
        hornFormula: hornResult.ok ? hornResult.value : undefined,
        activeView: 'clause-list',
      },
    };
  },
};

// HornSAT solver
const hornSATTransform: TransformDefinition = {
  type: 'hornsat',
  label: 'HornSAT Solve',
  description: 'Solve Horn formula using forward chaining',
  inputKind: 'cnf',
  outputKind: 'cnf',
  mode: 'animated',
  isApplicable: (data) => {
    if (data.kind !== 'cnf') return false;
    return data.hornFormula !== undefined;
  },
  execute: (data): TransformResult<CNFNodeData> | undefined => {
    if (data.kind !== 'cnf' || !data.hornFormula) return undefined;

    const result = solveHornSATWithTrace(data.hornFormula);

    return {
      outputData: {
        ...data,
        id: `hornsat-${Date.now()}`,
        label: result.satisfiable ? 'SAT' : 'UNSAT',
        trace: result.trace,
      },
      trace: result.trace,
    };
  },
};

// All transforms
const allTransforms: TransformDefinition[] = [
  toCNFTransform,
  hornSATTransform,
];

// Get transforms available for a specific node
export function getAvailableTransforms(data: NodeData): TransformDefinition[] {
  return allTransforms.filter(t => t.isApplicable(data));
}

// Get a specific transform by type
export function getTransform(type: string): TransformDefinition | undefined {
  return allTransforms.find(t => t.type === type);
}

// Execute a transform by type
export function executeTransform(type: string, data: NodeData): TransformResult | undefined {
  const transform = getTransform(type);
  if (!transform || !transform.isApplicable(data)) return undefined;
  return transform.execute(data);
}
