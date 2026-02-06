<script lang="ts">
  import type { CNF, Clause } from '$lib/ast/horn';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import type { ResolutionState } from '$lib/nodes/types';

  let {
    cnf,
    trace,
    compact = false
  }: {
    cnf: CNF;
    trace?: AlgorithmTrace<ResolutionState>;
    compact?: boolean;
  } = $props();

  // Format a clause for display
  function clauseStr(clause: Clause): string {
    if (clause.length === 0) return '[]';
    return clause.map(l => `${l.polarity === 'negative' ? '~' : ''}${l.name}`).join(' | ');
  }

  // Get current state from trace
  const currentState = $derived.by(() => {
    if (!trace || trace.steps.length === 0) return null;
    return trace.steps[trace.currentStepIndex]?.state ?? null;
  });

  // Clauses to display (from trace state or original CNF)
  const displayClauses = $derived.by(() => {
    if (currentState?.clauses) return currentState.clauses;
    return cnf;
  });

  // Build proof tree structure for visualization
  const proofTree = $derived.by(() => {
    if (!currentState?.proofParents) return [];

    const parents = currentState.proofParents;
    const nodes: {
      index: number;
      clause: Clause;
      parents: [number, number, string] | null;
      depth: number;
      isOriginal: boolean;
    }[] = [];

    // Calculate depth for each node (bottom-up)
    function getDepth(idx: number): number {
      if (idx < cnf.length) return 0;
      const parentInfo = parents.get(idx);
      if (!parentInfo) return 0;
      return 1 + Math.max(getDepth(parentInfo[0]), getDepth(parentInfo[1]));
    }

    for (let i = 0; i < displayClauses.length; i++) {
      nodes.push({
        index: i,
        clause: displayClauses[i],
        parents: parents.get(i) ?? null,
        depth: getDepth(i),
        isOriginal: i < cnf.length,
      });
    }

    return nodes.sort((a, b) => a.depth - b.depth);
  });

  // Currently highlighted clauses
  const highlightedClauses = $derived.by(() => {
    if (!trace || trace.steps.length === 0) return new Set<number>();
    const highlights = trace.steps[trace.currentStepIndex]?.highlights;
    return new Set(highlights?.clauses ?? []);
  });
</script>

<div class="resolution-dag-view" class:compact>
  {#if !trace}
    <div class="no-trace">
      <p>Run resolution to see proof DAG</p>
      <p class="hint">Apply Resolution transform to this CNF</p>
    </div>
  {:else if proofTree.length === 0}
    <div class="no-trace">
      <p>No resolution steps yet</p>
    </div>
  {:else}
    <div class="proof-container">
      <div class="step-info">
        {trace.steps[trace.currentStepIndex]?.description ?? ''}
      </div>

      <div class="clauses-list">
        {#each proofTree as node}
          <div
            class="clause-row"
            class:highlighted={highlightedClauses.has(node.index)}
            class:original={node.isOriginal}
            class:derived={!node.isOriginal}
            class:empty={node.clause.length === 0}
          >
            <span class="clause-index">[{node.index}]</span>
            <span class="clause-text">{clauseStr(node.clause)}</span>
            {#if node.parents}
              <span class="derivation">
                from [{node.parents[0]}] + [{node.parents[1]}] on {node.parents[2]}
              </span>
            {:else}
              <span class="derivation original-marker">original</span>
            {/if}
          </div>
        {/each}
      </div>

      {#if currentState?.emptyClauseFound}
        <div class="result unsat">UNSATISFIABLE</div>
      {:else if trace.currentStepIndex === trace.steps.length - 1 && !currentState?.emptyClauseFound}
        <div class="result sat">SATISFIABLE (saturated)</div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .resolution-dag-view {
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

  .proof-container {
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

  .clauses-list {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .clause-row {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.125rem 0.25rem;
    font-family: monospace;
    border-radius: 2px;
  }

  .clause-row.highlighted {
    background: var(--color-highlight, #fff3cd);
  }

  .clause-row.original {
    opacity: 0.8;
  }

  .clause-row.derived {
    font-weight: 500;
  }

  .clause-row.empty {
    background: var(--color-error-bg, #ffebee);
    font-weight: bold;
  }

  .clause-index {
    color: var(--color-text-muted, #666);
    min-width: 2rem;
  }

  .clause-text {
    flex: 1;
  }

  .derivation {
    font-size: 0.6rem;
    color: var(--color-text-muted, #999);
    font-style: italic;
  }

  .original-marker {
    color: var(--color-primary, #1976d2);
  }

  .result {
    text-align: center;
    padding: 0.5rem;
    border-radius: 3px;
    font-weight: bold;
  }

  .result.unsat {
    background: var(--color-error-bg, #ffebee);
    color: var(--color-error, #c62828);
  }

  .result.sat {
    background: var(--color-success-bg, #e8f5e9);
    color: var(--color-success, #2e7d32);
  }
</style>
