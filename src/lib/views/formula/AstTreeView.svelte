<script lang="ts">
  import { onMount } from 'svelte';
  import {
    SvelteFlow,
    Background,
    type Node,
    type Edge,
    type NodeTypes,
    Position,
    MarkerType,
  } from '@xyflow/svelte';
  import '@xyflow/svelte/dist/style.css';
  import type { Prop } from '$lib/ast/propositional';

  let { formula, compact = false }: { formula: Prop; compact?: boolean } = $props();

  // Layout options
  let shareSubterms = $state(true);
  let layoutDirection = $state<'TB' | 'LR'>('TB'); // Top-to-bottom or left-to-right

  interface AstNode {
    id: string;
    label: string;
    kind: string;
    children: string[]; // IDs of child nodes
  }

  // Build AST nodes with optional subterm sharing
  function buildAst(prop: Prop, share: boolean): { nodes: Map<string, AstNode>; rootId: string } {
    const nodes = new Map<string, AstNode>();
    const termToId = share ? new Map<string, string>() : null;
    let idCounter = 0;

    function getTermKey(prop: Prop): string {
      switch (prop.kind) {
        case 'var':
          return `var:${prop.name}`;
        case 'true':
          return 'true';
        case 'false':
          return 'false';
        case 'not':
          return `not:${getTermKey(prop.inner)}`;
        case 'and':
          return `and:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
        case 'or':
          return `or:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
        case 'implies':
          return `implies:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
        case 'iff':
          return `iff:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
      }
    }

    function visit(prop: Prop): string {
      // Check for shared subterm
      if (termToId) {
        const key = getTermKey(prop);
        const existing = termToId.get(key);
        if (existing) return existing;
      }

      const id = `n${idCounter++}`;

      // Record this term
      if (termToId) {
        termToId.set(getTermKey(prop), id);
      }

      let label: string;
      let children: string[] = [];

      switch (prop.kind) {
        case 'var':
          label = prop.name;
          break;
        case 'true':
          label = '⊤';
          break;
        case 'false':
          label = '⊥';
          break;
        case 'not':
          label = '¬';
          children = [visit(prop.inner)];
          break;
        case 'and':
          label = '∧';
          children = [visit(prop.left), visit(prop.right)];
          break;
        case 'or':
          label = '∨';
          children = [visit(prop.left), visit(prop.right)];
          break;
        case 'implies':
          label = '→';
          children = [visit(prop.left), visit(prop.right)];
          break;
        case 'iff':
          label = '↔';
          children = [visit(prop.left), visit(prop.right)];
          break;
      }

      nodes.set(id, { id, label, kind: prop.kind, children });
      return id;
    }

    const rootId = visit(prop);
    return { nodes, rootId };
  }

  // Layout using simple tree algorithm
  function layoutTree(
    astNodes: Map<string, AstNode>,
    rootId: string,
    direction: 'TB' | 'LR'
  ): { nodes: Node[]; edges: Edge[] } {
    const flowNodes: Node[] = [];
    const flowEdges: Edge[] = [];
    const nodePositions = new Map<string, { x: number; y: number }>();
    const nodeLevels = new Map<string, number>();
    const levelWidths = new Map<number, number>();

    // Calculate levels (depth) for each node
    function calcLevels(id: string, level: number) {
      const existing = nodeLevels.get(id);
      if (existing !== undefined && existing <= level) return;
      nodeLevels.set(id, level);

      const node = astNodes.get(id)!;
      for (const childId of node.children) {
        calcLevels(childId, level + 1);
      }
    }
    calcLevels(rootId, 0);

    // Group nodes by level
    const levelNodes = new Map<number, string[]>();
    for (const [id, level] of nodeLevels) {
      if (!levelNodes.has(level)) levelNodes.set(level, []);
      levelNodes.get(level)!.push(id);
    }

    // Position nodes
    const nodeSpacing = compact ? 60 : 80;
    const levelSpacing = compact ? 50 : 70;

    for (const [level, ids] of levelNodes) {
      const width = ids.length * nodeSpacing;
      levelWidths.set(level, width);

      ids.forEach((id, i) => {
        const x = (i - (ids.length - 1) / 2) * nodeSpacing;
        const y = level * levelSpacing;

        if (direction === 'TB') {
          nodePositions.set(id, { x, y });
        } else {
          nodePositions.set(id, { x: y, y: x });
        }
      });
    }

    // Create flow nodes
    for (const [id, astNode] of astNodes) {
      const pos = nodePositions.get(id) ?? { x: 0, y: 0 };
      const isLeaf = astNode.children.length === 0;
      const isOperator = ['not', 'and', 'or', 'implies', 'iff'].includes(astNode.kind);

      flowNodes.push({
        id,
        position: pos,
        data: { label: astNode.label },
        type: 'default',
        style: `
          background: ${isLeaf ? '#e3f2fd' : isOperator ? '#f3e5f5' : '#fff'};
          border: 1px solid ${isLeaf ? '#90caf9' : isOperator ? '#ce93d8' : '#ccc'};
          border-radius: ${isLeaf ? '4px' : '50%'};
          padding: ${compact ? '2px 6px' : '4px 10px'};
          font-size: ${compact ? '11px' : '14px'};
          font-family: 'Fira Code', monospace;
          min-width: ${isLeaf ? 'auto' : compact ? '20px' : '28px'};
          min-height: ${isLeaf ? 'auto' : compact ? '20px' : '28px'};
          display: flex;
          align-items: center;
          justify-content: center;
        `,
        sourcePosition: direction === 'TB' ? Position.Bottom : Position.Right,
        targetPosition: direction === 'TB' ? Position.Top : Position.Left,
      });
    }

    // Create edges
    for (const [id, astNode] of astNodes) {
      for (let i = 0; i < astNode.children.length; i++) {
        const childId = astNode.children[i];
        // Check if this edge already exists (for shared subterms)
        const edgeId = `e-${id}-${childId}-${i}`;
        flowEdges.push({
          id: edgeId,
          source: id,
          target: childId,
          style: 'stroke: #999; stroke-width: 1.5px;',
          markerEnd: { type: MarkerType.ArrowClosed, color: '#999' },
        });
      }
    }

    return { nodes: flowNodes, edges: flowEdges };
  }

  // Reactive graph data
  const graphData = $derived.by(() => {
    const { nodes: astNodes, rootId } = buildAst(formula, shareSubterms);
    return layoutTree(astNodes, rootId, layoutDirection);
  });
</script>

<div class="ast-tree-view" class:compact>
  {#if !compact}
    <div class="controls">
      <label>
        <input type="checkbox" bind:checked={shareSubterms} />
        Share subterms
      </label>
      <label>
        Direction:
        <select bind:value={layoutDirection}>
          <option value="TB">Top-down</option>
          <option value="LR">Left-right</option>
        </select>
      </label>
    </div>
  {/if}

  <div class="graph-container">
    <SvelteFlow
      nodes={graphData.nodes}
      edges={graphData.edges}
      fitView
      nodesDraggable={!compact}
      nodesConnectable={false}
      elementsSelectable={false}
      panOnDrag={!compact}
      zoomOnScroll={!compact}
      zoomOnPinch={!compact}
      zoomOnDoubleClick={false}
      preventScrolling={!compact}
      minZoom={0.5}
      maxZoom={2}
    >
      {#if !compact}
        <Background />
      {/if}
    </SvelteFlow>
  </div>
</div>

<style>
  .ast-tree-view {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 150px;
  }

  .ast-tree-view.compact {
    min-height: 80px;
  }

  .controls {
    display: flex;
    gap: 1rem;
    padding: 0.5rem;
    background: #f8f8f8;
    border-bottom: 1px solid #eee;
    font-size: 0.8rem;
  }

  .controls label {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    color: #666;
  }

  .controls select {
    padding: 0.15rem 0.3rem;
    border: 1px solid #ccc;
    border-radius: 4px;
    font-size: 0.75rem;
  }

  .controls input[type="checkbox"] {
    margin: 0;
  }

  .graph-container {
    flex: 1;
    min-height: 0;
  }

  .graph-container :global(.svelte-flow) {
    background: transparent;
  }

  .ast-tree-view.compact .graph-container :global(.svelte-flow__controls),
  .ast-tree-view.compact .graph-container :global(.svelte-flow__minimap),
  .ast-tree-view.compact .graph-container :global(.svelte-flow__attribution) {
    display: none;
  }
</style>
