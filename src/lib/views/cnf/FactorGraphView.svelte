<script lang="ts">
  import { onDestroy } from 'svelte';
  import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';
  import type { Simulation, SimulationNodeDatum, SimulationLinkDatum } from 'd3-force';
  import type { HornFormula } from '$lib/ast/horn';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import type { HornSATState } from '$lib/nodes/types';
  import { hornToGraph } from '$lib/graph/horn-to-graph';
  import type { GraphNode, GraphEdge, HypergraphData } from '$lib/graph/types';

  let {
    hornFormula,
    trace,
    compact = false,
  }: {
    hornFormula?: HornFormula;
    trace?: AlgorithmTrace<HornSATState>;
    compact?: boolean;
  } = $props();

  let containerWidth = $state(300);
  let containerHeight = $state(200);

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
      case 'variable': return compact ? 14 : 18;
      case 'junction': return compact ? 6 : 8;
      case 'bottom': return compact ? 14 : 18;
      default: return compact ? 10 : 12;
    }
  }

  // Build and update graph when hornFormula changes
  $effect(() => {
    if (simulation) {
      simulation.stop();
      simulation = null;
    }

    if (!hornFormula || hornFormula.length === 0) {
      simNodes = [];
      simEdges = [];
      return;
    }

    const graphData = hornToGraph(hornFormula);

    // Clone data for d3 mutation (D3 will replace string IDs with node object refs)
    const nodes: (GraphNode & SimulationNodeDatum)[] = graphData.nodes.map(n => ({ ...n }));
    const edges = graphData.edges.map(e => ({
      ...e,
    })) as (GraphEdge & SimulationLinkDatum<GraphNode & SimulationNodeDatum>)[];

    simNodes = nodes;
    simEdges = edges;

    const w = containerWidth;
    const h = containerHeight;

    simulation = forceSimulation(nodes)
      .force('link', forceLink(edges).id((d) => (d as GraphNode).id).distance(compact ? 40 : 60))
      .force('charge', forceManyBody().strength(compact ? -100 : -150))
      .force('center', forceCenter(w / 2, h / 2))
      .force('collide', forceCollide(compact ? 15 : 20))
      .on('tick', () => {
        simNodes = [...nodes];
        simEdges = [...edges];
      });
  });

  // Update node states based on trace
  $effect(() => {
    if (!trace || simNodes.length === 0) return;

    const step = trace.steps[trace.currentStepIndex];
    if (!step) return;

    const satisfied = step.state.satisfied;

    // Resolve D3 link endpoint to its node ID
    function resolveId(ref: string | SimulationNodeDatum): string {
      return typeof ref === 'string' ? ref : (ref as GraphNode & SimulationNodeDatum).id;
    }

    for (const node of simNodes) {
      if (node.kind === 'variable') {
        node.state = satisfied.has(node.id) ? 'satisfied' : 'neutral';
      } else if (node.kind === 'junction') {
        const incoming = simEdges.filter(e => resolveId(e.target) === node.id);
        const allSatisfied = incoming.every(e => satisfied.has(resolveId(e.source)));
        node.state = allSatisfied ? 'satisfied' : 'neutral';
      } else if (node.kind === 'bottom') {
        node.state = step.state.goalReached ? 'active' : 'neutral';
      }
    }

    for (const edge of simEdges) {
      edge.state = satisfied.has(resolveId(edge.source)) ? 'satisfied' : 'neutral';
    }

    // Trigger reactivity
    simNodes = [...simNodes];
    simEdges = [...simEdges];
  });

  // Re-center on resize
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

<div class="factor-graph-view" class:compact bind:clientWidth={containerWidth} bind:clientHeight={containerHeight}>
  {#if hornFormula}
    <svg width="100%" height="100%" viewBox="0 0 {containerWidth} {containerHeight}">
      <defs>
        <marker
          id="fg-arrowhead"
          markerWidth="8"
          markerHeight="6"
          refX="8"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 8 3, 0 6" fill="#666" />
        </marker>
        <marker
          id="fg-arrowhead-satisfied"
          markerWidth="8"
          markerHeight="6"
          refX="8"
          refY="3"
          orient="auto"
        >
          <polygon points="0 0, 8 3, 0 6" fill={colors.satisfied} />
        </marker>
      </defs>

      {#each simEdges as edge (edge.id)}
        <line
          x1={edgeSourceX(edge)}
          y1={edgeSourceY(edge)}
          x2={edgeTargetX(edge)}
          y2={edgeTargetY(edge)}
          stroke={colors[edge.state]}
          stroke-width={edge.state === 'neutral' ? 1 : 2}
          marker-end="url(#fg-arrowhead{edge.state === 'satisfied' ? '-satisfied' : ''})"
        />
      {/each}

      {#each simNodes as node (node.id)}
        {#if node.kind === 'variable'}
          <circle
            cx={node.x ?? 0}
            cy={node.y ?? 0}
            r={nodeRadius(node.kind)}
            fill="white"
            stroke={colors[node.state]}
            stroke-width={node.state === 'neutral' ? 1.5 : 2.5}
          />
          <text
            x={node.x ?? 0}
            y={node.y ?? 0}
            text-anchor="middle"
            dominant-baseline="central"
            font-size={compact ? 10 : 12}
            font-family="'Fira Code', monospace"
            fill={colors[node.state]}
            font-weight={node.state === 'neutral' ? 'normal' : 'bold'}
          >{node.label}</text>
        {:else if node.kind === 'junction'}
          <rect
            x={(node.x ?? 0) - 6}
            y={(node.y ?? 0) - 6}
            width="12"
            height="12"
            fill="white"
            stroke={colors[node.state]}
            stroke-width={node.state === 'neutral' ? 1 : 2}
            transform="rotate(45, {node.x ?? 0}, {node.y ?? 0})"
          />
        {:else if node.kind === 'bottom'}
          <circle
            cx={node.x ?? 0}
            cy={node.y ?? 0}
            r={nodeRadius(node.kind)}
            fill="white"
            stroke={colors[node.state]}
            stroke-width={node.state === 'neutral' ? 1.5 : 2.5}
          />
          <text
            x={node.x ?? 0}
            y={node.y ?? 0}
            text-anchor="middle"
            dominant-baseline="central"
            font-size={compact ? 12 : 14}
            fill={colors[node.state]}
            font-weight="bold"
          >⊥</text>
        {/if}
      {/each}
    </svg>
  {:else}
    <div class="no-graph">Not a Horn formula</div>
  {/if}
</div>

<style>
  .factor-graph-view {
    flex: 1;
    min-height: 0;
    min-width: 0;
    background: rgba(255, 255, 255, 0.6);
    border-radius: 4px;
    border: 1px solid #ddd;
  }

  .factor-graph-view.compact {
    min-height: 100px;
  }

  svg {
    display: block;
  }

  .no-graph {
    display: flex;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: #999;
    font-size: 0.85rem;
  }
</style>
