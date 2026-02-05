import type { Tree, SyntaxNode } from '@lezer/common';
import { type Prop, pVar, pNot, pAnd, pOr, pImplies, pIff, pTrue, pFalse } from '$lib/ast/propositional';

export type ParseOk = { ok: true; value: Prop };
export type ParseErr = { ok: false; error: string; position: number };
export type ParseResult = ParseOk | ParseErr;

export function parseProp(input: string, tree: Tree): ParseResult {
  const root = tree.topNode;

  // Check for error nodes anywhere in the tree
  let errorNode: SyntaxNode | null = null;
  tree.iterate({
    enter(node) {
      if (node.type.isError && !errorNode) {
        errorNode = node.node;
        return false;
      }
    }
  });

  if (errorNode) {
    const pos = (errorNode as SyntaxNode).from;
    return { ok: false, error: `Syntax error at position ${pos}`, position: pos };
  }

  // The top node is Formula, which should contain a single expression child
  const exprNode = root.firstChild;
  if (!exprNode) {
    return { ok: false, error: 'Empty input', position: 0 };
  }

  try {
    const result = nodeToProps(exprNode, input);
    return { ok: true, value: result };
  } catch (e) {
    return { ok: false, error: String(e), position: 0 };
  }
}

function nodeToProps(node: SyntaxNode, input: string): Prop {
  switch (node.name) {
    case 'Iff': {
      const children = getExprChildren(node);
      return buildLeftAssoc(children, input, pIff);
    }
    case 'Implies': {
      const children = getExprChildren(node);
      // Right-associative: fold from the right
      return buildRightAssoc(children, input, pImplies);
    }
    case 'Or': {
      const children = getExprChildren(node);
      return buildLeftAssoc(children, input, pOr);
    }
    case 'And': {
      const children = getExprChildren(node);
      return buildLeftAssoc(children, input, pAnd);
    }
    case 'Not': {
      // Not has an operator token then an operand
      const operand = getExprChildren(node);
      if (operand.length !== 1) {
        throw new Error(`Not node expected 1 child, got ${operand.length}`);
      }
      return pNot(nodeToProps(operand[0], input));
    }
    case 'Variable': {
      return pVar(input.slice(node.from, node.to));
    }
    case 'True': {
      return pTrue;
    }
    case 'False': {
      return pFalse;
    }
    case 'ParenExpr': {
      const children = getExprChildren(node);
      if (children.length !== 1) {
        throw new Error(`ParenExpr expected 1 child, got ${children.length}`);
      }
      return nodeToProps(children[0], input);
    }
    default:
      throw new Error(`Unknown node type: ${node.name}`);
  }
}

/** Get expression children of a node, skipping operator tokens and parens */
function getExprChildren(node: SyntaxNode): SyntaxNode[] {
  const children: SyntaxNode[] = [];
  let child = node.firstChild;
  while (child) {
    // Skip operator tokens and punctuation
    const name = child.name;
    if (
      name !== 'notOp' && name !== 'andOp' && name !== 'orOp' &&
      name !== 'impliesOp' && name !== 'iffOp' &&
      name !== '(' && name !== ')'
    ) {
      children.push(child);
    }
    child = child.nextSibling;
  }
  return children;
}

function buildLeftAssoc(
  children: SyntaxNode[],
  input: string,
  ctor: (l: Prop, r: Prop) => Prop
): Prop {
  let result = nodeToProps(children[0], input);
  for (let i = 1; i < children.length; i++) {
    result = ctor(result, nodeToProps(children[i], input));
  }
  return result;
}

function buildRightAssoc(
  children: SyntaxNode[],
  input: string,
  ctor: (l: Prop, r: Prop) => Prop
): Prop {
  let result = nodeToProps(children[children.length - 1], input);
  for (let i = children.length - 2; i >= 0; i--) {
    result = ctor(nodeToProps(children[i], input), result);
  }
  return result;
}
