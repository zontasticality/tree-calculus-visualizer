// Transform registry - maps node kinds to available transforms

import type { NodeData, CNFNodeData, CombinatorNodeData } from '$lib/nodes/types';
import type { TransformDefinition, TransformResult } from './types';
import { isHornFormula, isCNF } from '$lib/ast/horn';
import { reduceToNormalForm, isNormalForm } from '$lib/ast/combinator';
import { solveHornSATWithTrace } from './impl/hornsat';
import { tseitinTransform } from './impl/tseitin';
import { solveWithResolution } from './impl/resolution';
import { solveWithDPLL } from './impl/dpll';
import { formulaToCombinator } from './impl/bracket-abstraction';
import { solveWith2SAT, is2CNF } from './impl/two-sat';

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

// Tseitin transformation - convert any formula to equisatisfiable CNF
const tseitinTransformDef: TransformDefinition = {
  type: 'tseitin',
  label: 'Tseitin CNF',
  description: 'Convert formula to equisatisfiable CNF using auxiliary variables',
  inputKind: 'formula',
  outputKind: 'cnf',
  mode: 'animated',
  isApplicable: (data) => {
    // Applicable to any formula (more useful for non-CNF formulas)
    return data.kind === 'formula';
  },
  execute: (data): TransformResult<CNFNodeData> | undefined => {
    if (data.kind !== 'formula') return undefined;

    const result = tseitinTransform(data.formula);
    const hornResult = isHornFormula(data.formula);

    return {
      outputData: {
        id: `tseitin-${Date.now()}`,
        kind: 'cnf',
        label: 'Tseitin CNF',
        cnf: result.cnf,
        // Only preserve Horn formula if original was Horn and we're parsing it directly
        hornFormula: undefined,
        activeView: 'clause-list',
      },
      trace: result.trace,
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
        solverType: 'hornsat' as const,
        trace: result.trace,
      },
      trace: result.trace,
    };
  },
};

// Resolution SAT solver
const resolutionTransform: TransformDefinition = {
  type: 'resolution',
  label: 'Resolution',
  description: 'Solve CNF using resolution refutation',
  inputKind: 'cnf',
  outputKind: 'cnf',
  mode: 'animated',
  isApplicable: (data) => data.kind === 'cnf',
  execute: (data): TransformResult<CNFNodeData> | undefined => {
    if (data.kind !== 'cnf') return undefined;

    const result = solveWithResolution(data.cnf);

    return {
      outputData: {
        ...data,
        id: `resolution-${Date.now()}`,
        label: result.satisfiable ? 'SAT' : 'UNSAT',
        solverType: 'resolution' as const,
        trace: result.trace,
        activeView: 'resolution-dag',
      },
      trace: result.trace,
    };
  },
};

// DPLL SAT solver
const dpllTransform: TransformDefinition = {
  type: 'dpll',
  label: 'DPLL',
  description: 'Solve CNF using DPLL algorithm with backtracking',
  inputKind: 'cnf',
  outputKind: 'cnf',
  mode: 'animated',
  isApplicable: (data) => data.kind === 'cnf',
  execute: (data): TransformResult<CNFNodeData> | undefined => {
    if (data.kind !== 'cnf') return undefined;

    const result = solveWithDPLL(data.cnf);

    return {
      outputData: {
        ...data,
        id: `dpll-${Date.now()}`,
        label: result.satisfiable ? 'SAT' : 'UNSAT',
        solverType: 'dpll' as const,
        trace: result.trace,
        activeView: 'assignment',
      },
      trace: result.trace,
    };
  },
};

// Bracket abstraction - convert formula to combinator proof term
const bracketAbstractionTransform: TransformDefinition = {
  type: 'bracket-abstraction',
  label: 'To Combinator',
  description: 'Convert formula to SKI combinator proof term (Curry-Howard)',
  inputKind: 'formula',
  outputKind: 'combinator',
  mode: 'animated',
  isApplicable: (data) => data.kind === 'formula',
  execute: (data): TransformResult<CombinatorNodeData> | undefined => {
    if (data.kind !== 'formula') return undefined;

    const result = formulaToCombinator(data.formula);

    if (!result.term) {
      // Formula is not provable or uses unsupported connectives
      const lastStep = result.trace.steps[result.trace.steps.length - 1];
      const isFragmentError = lastStep?.state?.step === 'error';
      return {
        outputData: {
          id: `combinator-${Date.now()}`,
          kind: 'combinator',
          label: isFragmentError ? 'Unsupported' : 'Not Provable',
          term: { kind: 'I' }, // Placeholder
          activeView: 'term',
        },
        trace: result.trace,
      };
    }

    return {
      outputData: {
        id: `combinator-${Date.now()}`,
        kind: 'combinator',
        label: 'Proof Term',
        term: result.term,
        activeView: 'term',
      },
      trace: result.trace,
    };
  },
};

// 2-SAT solver
const twoSATTransform: TransformDefinition = {
  type: 'two-sat',
  label: '2-SAT',
  description: 'Solve 2-CNF using implication graph and SCC',
  inputKind: 'cnf',
  outputKind: 'cnf',
  mode: 'animated',
  isApplicable: (data) => {
    if (data.kind !== 'cnf') return false;
    return is2CNF(data.cnf);
  },
  execute: (data): TransformResult<CNFNodeData> | undefined => {
    if (data.kind !== 'cnf') return undefined;

    const result = solveWith2SAT(data.cnf);

    return {
      outputData: {
        ...data,
        id: `2sat-${Date.now()}`,
        label: result.satisfiable ? 'SAT' : 'UNSAT',
        solverType: '2sat' as const,
        trace: result.trace,
        activeView: 'implication-graph',
      },
      trace: result.trace,
    };
  },
};

// Combinator reduction
const reduceTransform: TransformDefinition = {
  type: 'reduce',
  label: 'Reduce',
  description: 'Reduce combinator term to normal form',
  inputKind: 'combinator',
  outputKind: 'combinator',
  mode: 'discrete',
  isApplicable: (data) => {
    if (data.kind !== 'combinator') return false;
    return !isNormalForm(data.term);
  },
  execute: (data): TransformResult<CombinatorNodeData> | undefined => {
    if (data.kind !== 'combinator') return undefined;

    const { result, steps } = reduceToNormalForm(data.term, 200);

    return {
      outputData: {
        id: `reduced-${Date.now()}`,
        kind: 'combinator',
        label: `Normal Form (${steps.length} steps)`,
        term: result,
        activeView: 'term',
      },
    };
  },
};

// All transforms
const allTransforms: TransformDefinition[] = [
  toCNFTransform,
  tseitinTransformDef,
  hornSATTransform,
  resolutionTransform,
  dpllTransform,
  twoSATTransform,
  bracketAbstractionTransform,
  reduceTransform,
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
