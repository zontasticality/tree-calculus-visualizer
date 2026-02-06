// Node factory functions

import type { Prop } from '$lib/ast/propositional';
import type { CombTerm } from '$lib/ast/combinator';
import type { FormulaNodeData, CNFNodeData, CombinatorNodeData } from './types';
import { isCNF, isHornFormula } from '$lib/ast/horn';

let nodeIdCounter = 0;

function generateId(prefix: string): string {
  return `${prefix}-${++nodeIdCounter}`;
}

export function createFormulaNode(
  formula: Prop,
  inputText: string,
  label?: string
): FormulaNodeData {
  return {
    id: generateId('formula'),
    kind: 'formula',
    label: label ?? 'Formula',
    formula,
    inputText,
    activeView: 'latex',
  };
}

export function createCNFNodeFromFormula(formula: Prop): CNFNodeData | null {
  const cnfResult = isCNF(formula);
  if (!cnfResult.ok) return null;

  const hornResult = isHornFormula(formula);

  return {
    id: generateId('cnf'),
    kind: 'cnf',
    label: hornResult.ok ? 'Horn CNF' : 'CNF',
    cnf: cnfResult.value,
    hornFormula: hornResult.ok ? hornResult.value : undefined,
    activeView: 'clause-list',
  };
}

export function createCombinatorNode(
  term: CombTerm,
  label?: string
): CombinatorNodeData {
  return {
    id: generateId('combinator'),
    kind: 'combinator',
    label: label ?? 'Combinator',
    term,
    activeView: 'term',
  };
}

// Reset ID counter (useful for tests)
export function resetNodeIdCounter(): void {
  nodeIdCounter = 0;
}
