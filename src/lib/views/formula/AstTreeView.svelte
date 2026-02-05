<script lang="ts">
  import type { Prop } from '$lib/ast/propositional';

  let { formula, compact = false }: { formula: Prop; compact?: boolean } = $props();

  // Layout options
  let shareSubterms = $state(true);
  let layoutDirection = $state<'TB' | 'LR'>('TB');

  interface AstNode {
    id: string;
    label: string;
    kind: string;
    children: string[];
    x: number;
    y: number;
  }

  interface LayoutResult {
    nodes: AstNode[];
    edges: { from: string; to: string; fromX: number; fromY: number; toX: number; toY: number }[];
    width: number;
    height: number;
  }

  function buildAndLayoutAst(prop: Prop, share: boolean, direction: 'TB' | 'LR'): LayoutResult {
    const nodesMap = new Map<string, AstNode>();
    const termToId = share ? new Map<string, string>() : null;
    let idCounter = 0;

    function getTermKey(prop: Prop): string {
      switch (prop.kind) {
        case 'var': return `var:${prop.name}`;
        case 'true': return 'true';
        case 'false': return 'false';
        case 'not': return `not:${getTermKey(prop.inner)}`;
        case 'and': return `and:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
        case 'or': return `or:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
        case 'implies': return `implies:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
        case 'iff': return `iff:${getTermKey(prop.left)}:${getTermKey(prop.right)}`;
      }
    }

    function visit(prop: Prop): string {
      if (termToId) {
        const key = getTermKey(prop);
        const existing = termToId.get(key);
        if (existing) return existing;
      }

      const id = `n${idCounter++}`;
      if (termToId) {
        termToId.set(getTermKey(prop), id);
      }

      let label: string;
      let children: string[] = [];

      switch (prop.kind) {
        case 'var': label = prop.name; break;
        case 'true': label = '⊤'; break;
        case 'false': label = '⊥'; break;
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

      nodesMap.set(id, { id, label, kind: prop.kind, children, x: 0, y: 0 });
      return id;
    }

    const rootId = visit(prop);

    // Calculate positions using a simple tree layout
    const nodeLevels = new Map<string, number>();
    const levelNodes = new Map<number, string[]>();

    function calcLevels(id: string, level: number) {
      const existing = nodeLevels.get(id);
      if (existing !== undefined && existing <= level) return;
      nodeLevels.set(id, level);

      const node = nodesMap.get(id)!;
      for (const childId of node.children) {
        calcLevels(childId, level + 1);
      }
    }
    calcLevels(rootId, 0);

    for (const [id, level] of nodeLevels) {
      if (!levelNodes.has(level)) levelNodes.set(level, []);
      levelNodes.get(level)!.push(id);
    }

    const nodeSpacing = compact ? 50 : 70;
    const levelSpacing = compact ? 45 : 60;
    const padding = 30;

    let maxX = 0;
    let maxY = 0;

    for (const [level, ids] of levelNodes) {
      ids.forEach((id, i) => {
        const node = nodesMap.get(id)!;
        const xPos = padding + (i - (ids.length - 1) / 2) * nodeSpacing + (ids.length - 1) * nodeSpacing / 2;
        const yPos = padding + level * levelSpacing;

        if (direction === 'TB') {
          node.x = xPos;
          node.y = yPos;
        } else {
          node.x = yPos;
          node.y = xPos;
        }

        maxX = Math.max(maxX, node.x);
        maxY = Math.max(maxY, node.y);
      });
    }

    // Build edges
    const edges: LayoutResult['edges'] = [];
    for (const [id, node] of nodesMap) {
      for (const childId of node.children) {
        const child = nodesMap.get(childId)!;
        edges.push({
          from: id,
          to: childId,
          fromX: node.x,
          fromY: node.y,
          toX: child.x,
          toY: child.y,
        });
      }
    }

    return {
      nodes: Array.from(nodesMap.values()),
      edges,
      width: maxX + padding * 2,
      height: maxY + padding * 2,
    };
  }

  const layout = $derived(buildAndLayoutAst(formula, shareSubterms, layoutDirection));

  function getNodeColor(kind: string): { bg: string; border: string } {
    const isLeaf = ['var', 'true', 'false'].includes(kind);
    if (isLeaf) return { bg: '#e3f2fd', border: '#90caf9' };
    return { bg: '#f3e5f5', border: '#ce93d8' };
  }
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
    <svg
      viewBox="0 0 {Math.max(layout.width, 100)} {Math.max(layout.height, 80)}"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <marker
          id="ast-arrow"
          markerWidth="6"
          markerHeight="6"
          refX="5"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 6 3, 0 6" fill="#999" />
        </marker>
      </defs>

      <!-- Edges -->
      {#each layout.edges as edge (edge.from + '-' + edge.to)}
        <line
          x1={edge.fromX}
          y1={edge.fromY}
          x2={edge.toX}
          y2={edge.toY}
          stroke="#999"
          stroke-width="1.5"
          marker-end="url(#ast-arrow)"
        />
      {/each}

      <!-- Nodes -->
      {#each layout.nodes as node (node.id)}
        {@const colors = getNodeColor(node.kind)}
        {@const isLeaf = ['var', 'true', 'false'].includes(node.kind)}
        {@const size = compact ? 12 : 16}

        {#if isLeaf}
          <rect
            x={node.x - size}
            y={node.y - size / 1.5}
            width={size * 2}
            height={size * 1.3}
            rx="3"
            fill={colors.bg}
            stroke={colors.border}
            stroke-width="1.5"
          />
        {:else}
          <circle
            cx={node.x}
            cy={node.y}
            r={size}
            fill={colors.bg}
            stroke={colors.border}
            stroke-width="1.5"
          />
        {/if}

        <text
          x={node.x}
          y={node.y}
          text-anchor="middle"
          dominant-baseline="central"
          font-size={compact ? 10 : 13}
          font-family="'Fira Code', monospace"
          fill="#333"
        >{node.label}</text>
      {/each}
    </svg>
  </div>
</div>

<style>
  .ast-tree-view {
    display: flex;
    flex-direction: column;
    height: 100%;
    min-height: 80px;
  }

  .controls {
    display: flex;
    gap: 1rem;
    padding: 0.5rem;
    background: #f8f8f8;
    border-bottom: 1px solid #eee;
    font-size: 0.8rem;
    flex-shrink: 0;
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
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: auto;
    padding: 0.5rem;
  }

  svg {
    max-width: 100%;
    max-height: 100%;
    display: block;
  }
</style>
