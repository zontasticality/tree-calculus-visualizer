import type { HornFormula } from '$lib/ast/horn';
import { classifyHornClause } from '$lib/ast/horn';
import type { GraphNode, GraphEdge, HypergraphData } from './types';

export function hornToGraph(formula: HornFormula): HypergraphData {
  const nodes = new Map<string, GraphNode>();
  const edges: GraphEdge[] = [];
  let junctionCount = 0;

  function ensureVarNode(name: string, initialFact = false): GraphNode {
    let node = nodes.get(name);
    if (!node) {
      node = {
        id: name,
        kind: 'variable',
        label: name,
        state: 'neutral',
        initialFact: false,
      };
      nodes.set(name, node);
    }
    if (initialFact) node.initialFact = true;
    return node;
  }

  function ensureBottomNode(): GraphNode {
    const id = '⊥';
    let node = nodes.get(id);
    if (!node) {
      node = {
        id,
        kind: 'bottom',
        label: '⊥',
        state: 'neutral',
      };
      nodes.set(id, node);
    }
    return node;
  }

  for (const clause of formula) {
    const type = classifyHornClause(clause);

    switch (type) {
      case 'fact': {
        // Just a positive literal - mark as initial fact
        ensureVarNode(clause.positive!, true);
        break;
      }
      case 'rule': {
        const consequent = ensureVarNode(clause.positive!);
        if (clause.negatives.length === 1) {
          // Single antecedent: direct edge
          const antecedent = ensureVarNode(clause.negatives[0]);
          edges.push({
            id: `e-${antecedent.id}-${consequent.id}`,
            source: antecedent.id,
            target: consequent.id,
            state: 'neutral',
          });
        } else {
          // Multiple antecedents: junction node
          const jId = `j${junctionCount++}`;
          const junction: GraphNode = {
            id: jId,
            kind: 'junction',
            label: '∧',
            state: 'neutral',
          };
          nodes.set(jId, junction);
          for (const neg of clause.negatives) {
            const antecedent = ensureVarNode(neg);
            edges.push({
              id: `e-${antecedent.id}-${jId}`,
              source: antecedent.id,
              target: jId,
              state: 'neutral',
            });
          }
          edges.push({
            id: `e-${jId}-${consequent.id}`,
            source: jId,
            target: consequent.id,
            state: 'neutral',
          });
        }
        break;
      }
      case 'goal': {
        const bottom = ensureBottomNode();
        if (clause.negatives.length === 1) {
          const antecedent = ensureVarNode(clause.negatives[0]);
          edges.push({
            id: `e-${antecedent.id}-${bottom.id}`,
            source: antecedent.id,
            target: bottom.id,
            state: 'neutral',
          });
        } else {
          const jId = `j${junctionCount++}`;
          const junction: GraphNode = {
            id: jId,
            kind: 'junction',
            label: '∧',
            state: 'neutral',
          };
          nodes.set(jId, junction);
          for (const neg of clause.negatives) {
            const antecedent = ensureVarNode(neg);
            edges.push({
              id: `e-${antecedent.id}-${jId}`,
              source: antecedent.id,
              target: jId,
              state: 'neutral',
            });
          }
          edges.push({
            id: `e-${jId}-${bottom.id}`,
            source: jId,
            target: bottom.id,
            state: 'neutral',
          });
        }
        break;
      }
      case 'empty':
        // Skip empty clauses
        break;
    }
  }

  return {
    nodes: Array.from(nodes.values()),
    edges,
  };
}
