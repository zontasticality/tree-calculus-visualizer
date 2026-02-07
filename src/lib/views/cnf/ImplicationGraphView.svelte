<script lang="ts">
  import type { CNF } from '$lib/ast/horn';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import type { TwoSATState } from '$lib/nodes/types';

  let {
    cnf,
    trace,
    compact = false
  }: {
    cnf: CNF;
    trace?: AlgorithmTrace<TwoSATState>;
    compact?: boolean;
  } = $props();

  // Get current state from trace
  const currentState = $derived.by(() => {
    if (!trace || trace.steps.length === 0) return null;
    return trace.steps[trace.currentStepIndex]?.state ?? null;
  });

  // Graph data
  const graphData = $derived.by(() => {
    if (!currentState?.implicationGraph) return { nodes: [], edges: [] };
    return currentState.implicationGraph;
  });

  // SCCs
  const sccs = $derived.by(() => {
    if (!currentState?.sccs) return [];
    return currentState.sccs;
  });

  // SCC membership map
  const sccMap = $derived.by(() => {
    const map = new Map<string, number>();
    sccs.forEach((scc, idx) => {
      scc.forEach(node => map.set(node, idx));
    });
    return map;
  });

  // Current SCC being processed
  const currentSCCIndex = $derived.by(() => {
    return currentState?.currentSCC ?? -1;
  });

  // Assignment
  const assignment = $derived.by(() => {
    if (!currentState?.assignment) return new Map<string, boolean>();
    return currentState.assignment;
  });

  // Color for SCC
  function getSCCColor(index: number): string {
    const colors = [
      '#e3f2fd', '#fce4ec', '#e8f5e9', '#fff3e0', '#f3e5f5',
      '#e0f2f1', '#fff8e1', '#e8eaf6', '#fbe9e7', '#e0f7fa',
    ];
    return colors[index % colors.length];
  }

  // Get node's assigned value
  function getNodeValue(node: string): boolean | null {
    const isNegated = node.startsWith('~');
    const varName = isNegated ? node.slice(1) : node;
    const value = assignment.get(varName);
    if (value === undefined) return null;
    return isNegated ? !value : value;
  }
</script>

<div class="implication-graph-view" class:compact>
  {#if !trace}
    <div class="no-trace">
      <p>Run 2-SAT to see implication graph</p>
      <p class="hint">Apply 2-SAT transform to this CNF</p>
    </div>
  {:else}
    <div class="content">
      <div class="step-info">
        {trace.steps[trace.currentStepIndex]?.description ?? ''}
      </div>

      <div class="sections">
        <!-- Implication Graph -->
        <div class="section">
          <h4>Implication Graph</h4>
          {#if graphData.nodes.length > 0}
            <div class="graph-stats">
              {graphData.nodes.length} nodes, {graphData.edges.length} edges
            </div>
            <div class="edges-list">
              {#each graphData.edges as edge}
                <div class="edge">
                  <span class="from">{edge.from}</span>
                  <span class="arrow">→</span>
                  <span class="to">{edge.to}</span>
                </div>
              {/each}
            </div>
          {:else}
            <p class="empty">No graph data</p>
          {/if}
        </div>

        <!-- SCCs -->
        {#if sccs.length > 0}
          <div class="section">
            <h4>Strongly Connected Components</h4>
            <div class="sccs-list">
              {#each sccs as scc, i}
                <div
                  class="scc"
                  class:current={i === currentSCCIndex}
                  style:background-color={getSCCColor(i)}
                >
                  <span class="scc-index">SCC {i}:</span>
                  <span class="scc-nodes">{scc.join(', ')}</span>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <!-- Assignment -->
        {#if assignment.size > 0}
          <div class="section">
            <h4>Assignment</h4>
            <div class="assignment-list">
              {#each [...assignment.entries()].sort((a, b) => a[0].localeCompare(b[0])) as [varName, value]}
                <div class="assignment-entry">
                  <span class="var-name">{varName}</span>
                  <span class="equals">=</span>
                  <span class="var-value" class:true-val={value} class:false-val={!value}>
                    {value ? 'T' : 'F'}
                  </span>
                </div>
              {/each}
            </div>
          </div>
        {/if}
      </div>

      {#if currentState && currentState.satisfiable !== null}
        <div class="result" class:sat={currentState.satisfiable} class:unsat={!currentState.satisfiable}>
          {#if currentState.contradiction}
            CONTRADICTION: x and ~x in same SCC
          {:else}
            {currentState.satisfiable ? 'SATISFIABLE' : 'UNSATISFIABLE'}
          {/if}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .implication-graph-view {
    display: flex;
    flex-direction: column;
    padding: 0.5rem;
    overflow: hidden;
    height: 100%;
    font-size: 0.75rem;
  }

  .compact {
    font-size: 0.65rem;
  }

  .no-trace {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--color-text-muted, #666);
    text-align: center;
  }

  .hint {
    font-size: 0.65rem;
    margin-top: 0.25rem;
    opacity: 0.7;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    height: 100%;
  }

  .step-info {
    padding: 0.25rem 0.5rem;
    background: var(--color-bg-secondary, #f5f5f5);
    border-radius: 3px;
    font-family: monospace;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sections {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
  }

  .section h4 {
    margin: 0 0 0.25rem 0;
    font-size: 0.7rem;
    color: var(--color-text-muted, #666);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .graph-stats {
    font-size: 0.65rem;
    color: var(--color-text-muted, #999);
    margin-bottom: 0.25rem;
  }

  .edges-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
    max-height: 100px;
    overflow-y: auto;
  }

  .edge {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.25rem;
    background: var(--color-bg-secondary, #f5f5f5);
    border-radius: 2px;
    font-family: monospace;
    font-size: 0.65rem;
  }

  .arrow {
    color: var(--color-primary, #1976d2);
  }

  .sccs-list {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .scc {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem 0.5rem;
    border-radius: 3px;
    font-family: monospace;
  }

  .scc.current {
    outline: 2px solid var(--color-primary, #1976d2);
  }

  .scc-index {
    font-weight: 500;
    color: var(--color-text-muted, #666);
  }

  .scc-nodes {
    font-size: 0.7rem;
  }

  .assignment-list {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
  }

  .assignment-entry {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.375rem;
    background: var(--color-bg-secondary, #f5f5f5);
    border-radius: 3px;
    font-family: monospace;
  }

  .var-name {
    font-weight: 500;
  }

  .equals {
    color: var(--color-text-muted, #999);
  }

  .var-value {
    font-weight: bold;
  }

  .true-val {
    color: var(--color-success, #2e7d32);
  }

  .false-val {
    color: var(--color-error, #c62828);
  }

  .empty {
    color: var(--color-text-muted, #999);
    font-style: italic;
  }

  .result {
    text-align: center;
    padding: 0.5rem;
    border-radius: 3px;
    font-weight: bold;
  }

  .result.sat {
    background: var(--color-success-bg, #e8f5e9);
    color: var(--color-success, #2e7d32);
  }

  .result.unsat {
    background: var(--color-error-bg, #ffebee);
    color: var(--color-error, #c62828);
  }
</style>
