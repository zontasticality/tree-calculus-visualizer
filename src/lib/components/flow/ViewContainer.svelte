<script lang="ts">
  import type { NodeData } from '$lib/nodes/types';
  import LatexView from '$lib/views/formula/LatexView.svelte';
  import AstTreeView from '$lib/views/formula/AstTreeView.svelte';
  import TypeView from '$lib/views/formula/TypeView.svelte';
  import ClauseListView from '$lib/views/cnf/ClauseListView.svelte';
  import FactorGraphView from '$lib/views/cnf/FactorGraphView.svelte';

  let { data, compact = true }: { data: NodeData; compact?: boolean } = $props();
</script>

<div class="view-container">
  {#if data.kind === 'formula'}
    {#if data.activeView === 'latex'}
      <LatexView formula={data.formula} {compact} />
    {:else if data.activeView === 'ast-tree'}
      <AstTreeView formula={data.formula} {compact} />
    {:else if data.activeView === 'type-annotation'}
      <TypeView formula={data.formula} {compact} />
    {/if}
  {:else if data.kind === 'cnf'}
    {#if data.activeView === 'clause-list'}
      <ClauseListView
        cnf={data.cnf}
        hornFormula={data.hornFormula}
        trace={data.trace}
        {compact}
      />
    {:else if data.activeView === 'factor-graph'}
      <FactorGraphView
        hornFormula={data.hornFormula}
        trace={data.trace}
        {compact}
      />
    {/if}
  {/if}
</div>

<style>
  .view-container {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
</style>
