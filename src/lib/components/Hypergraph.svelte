<script lang="ts">
  import { onDestroy } from 'svelte';
  import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';
  import type { Simulation, SimulationNodeDatum, SimulationLinkDatum } from 'd3-force';
  import type { HypergraphData, GraphNode, GraphEdge } from '$lib/graph/types';

  let { data }: { data: HypergraphData } = $props();

  let containerWidth = $state(600);
  let containerHeight = $state(400);

  // Reactive simulation state
  let simNodes: (GraphNode & SimulationNodeDatum)[] = $state([]);
  let simEdges: (GraphEdge & SimulationLinkDatum<GraphNode & SimulationNodeDatum>)[] = $state([]);
  let simulation: Simulation<GraphNode & SimulationNodeDatum, SimulationLinkDatum<GraphNode & SimulationNodeDatum>> | null = null;

  const colors = {
    neutral: '#999',
    active: '#4a90d9',
    satisfied: '#4caf50',
  };

  function nodeRadius(kind: string): number {
    switch (kind) {
      case 'variable': return 20;
      case 'junction': return 10;
      case 'bottom': return 20;
      default: return 15;
    }
  }

  $effect(() => {
    // Rebuild simulation when data changes
    if (simulation) {
      simulation.stop();
      simulation = null;
    }

    if (!data || data.nodes.length === 0) {
      simNodes = [];
      simEdges = [];
      return;
    }

    // Clone data for d3 mutation (D3 will replace string IDs with node object refs)
    const nodes: (GraphNode & SimulationNodeDatum)[] = data.nodes.map(n => ({ ...n }));
    const edges = data.edges.map(e => ({
      ...e,
    })) as (GraphEdge & SimulationLinkDatum<GraphNode & SimulationNodeDatum>)[];

    simNodes = nodes;
    simEdges = edges;

    const w = containerWidth;
    const h = containerHeight;

    simulation = forceSimulation(nodes)
      .force('link', forceLink(edges).id((d) => (d as GraphNode).id).distance(80))
      .force('charge', forceManyBody().strength(-200))
      .force('center', forceCenter(w / 2, h / 2))
      .force('collide', forceCollide(30))
      .on('tick', () => {
        // Trigger reactivity by reassigning
        simNodes = [...nodes];
        simEdges = [...edges];
      });
  });

  // Re-center simulation when container resizes
  $effect(() => {
    if (simulation) {
      simulation.force('center', forceCenter(containerWidth / 2, containerHeight / 2));
      simulation.alpha(0.3).restart();
    }
  });

  onDestroy(() => {
    simulation?.stop();
  });

  // D3 replaces string source/target with node object references after simulation starts
  function resolvedNode(ref: string | SimulationNodeDatum): SimulationNodeDatum | null {
    return typeof ref === 'object' ? ref : null;
  }
  function edgeSourceX(e: typeof simEdges[number]): number { return resolvedNode(e.source)?.x ?? 0; }
  function edgeSourceY(e: typeof simEdges[number]): number { return resolvedNode(e.source)?.y ?? 0; }
  function edgeTargetX(e: typeof simEdges[number]): number { return resolvedNode(e.target)?.x ?? 0; }
  function edgeTargetY(e: typeof simEdges[number]): number { return resolvedNode(e.target)?.y ?? 0; }
</script>

<div class="graph-container" bind:clientWidth={containerWidth} bind:clientHeight={containerHeight}>
  <svg width="100%" height="100%" viewBox="0 0 {containerWidth} {containerHeight}">
    <defs>
      <marker
        id="arrowhead"
        markerWidth="10"
        markerHeight="7"
        refX="10"
        refY="3.5"
        orient="auto"
      >
        <polygon points="0 0, 10 3.5, 0 7" fill="#666" />
      </marker>
      <marker
        id="arrowhead-active"
        markerWidth="10"
        markerHeight="7"
        refX="10"
        refY="3.5"
        orient="auto"
      >
        <polygon points="0 0, 10 3.5, 0 7" fill={colors.active} />
      </marker>
      <marker
        id="arrowhead-satisfied"
        markerWidth="10"
        markerHeight="7"
        refX="10"
        refY="3.5"
        orient="auto"
      >
        <polygon points="0 0, 10 3.5, 0 7" fill={colors.satisfied} />
      </marker>
    </defs>

    <!-- Edges -->
    {#each simEdges as edge (edge.id)}
      <line
        x1={edgeSourceX(edge)}
        y1={edgeSourceY(edge)}
        x2={edgeTargetX(edge)}
        y2={edgeTargetY(edge)}
        stroke={colors[edge.state]}
        stroke-width={edge.state === 'neutral' ? 1.5 : 2.5}
        marker-end="url(#arrowhead{edge.state === 'neutral' ? '' : '-' + edge.state})"
      />
    {/each}

    <!-- Nodes -->
    {#each simNodes as node (node.id)}
      {#if node.kind === 'variable'}
        <circle
          cx={node.x ?? 0}
          cy={node.y ?? 0}
          r={nodeRadius(node.kind)}
          fill="white"
          stroke={colors[node.state]}
          stroke-width={node.state === 'neutral' ? 2 : 3}
        />
        <text
          x={node.x ?? 0}
          y={node.y ?? 0}
          text-anchor="middle"
          dominant-baseline="central"
          font-size="14"
          font-family="'Fira Code', monospace"
          fill={colors[node.state]}
          font-weight={node.state === 'neutral' ? 'normal' : 'bold'}
        >{node.label}</text>
      {:else if node.kind === 'junction'}
        <!-- Diamond shape for junction -->
        <rect
          x={(node.x ?? 0) - 8}
          y={(node.y ?? 0) - 8}
          width="16"
          height="16"
          fill="white"
          stroke={colors[node.state]}
          stroke-width={node.state === 'neutral' ? 1.5 : 2.5}
          transform="rotate(45, {node.x ?? 0}, {node.y ?? 0})"
        />
      {:else if node.kind === 'bottom'}
        <circle
          cx={node.x ?? 0}
          cy={node.y ?? 0}
          r={nodeRadius(node.kind)}
          fill="white"
          stroke={colors[node.state]}
          stroke-width={node.state === 'neutral' ? 2 : 3}
        />
        <text
          x={node.x ?? 0}
          y={node.y ?? 0}
          text-anchor="middle"
          dominant-baseline="central"
          font-size="18"
          fill={colors[node.state]}
          font-weight="bold"
        >⊥</text>
      {/if}
    {/each}
  </svg>
</div>

<style>
  .graph-container {
    flex: 1;
    min-height: 0;
    position: relative;
  }

  svg {
    display: block;
    background: rgba(255, 255, 255, 0.6);
    border-radius: 8px;
    border: 1px solid #ddd;
  }
</style>
