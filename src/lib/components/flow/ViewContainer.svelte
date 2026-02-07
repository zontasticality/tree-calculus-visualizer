<script lang="ts">
  import type { NodeData, HornSATState, ResolutionState, DPLLState, TwoSATState } from '$lib/nodes/types';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import LatexView from '$lib/views/formula/LatexView.svelte';
  import AstTreeView from '$lib/views/formula/AstTreeView.svelte';
  import TypeView from '$lib/views/formula/TypeView.svelte';
  import TruthTableView from '$lib/views/formula/TruthTableView.svelte';
  import ClauseListView from '$lib/views/cnf/ClauseListView.svelte';
  import FactorGraphView from '$lib/views/cnf/FactorGraphView.svelte';
  import ResolutionDAGView from '$lib/views/cnf/ResolutionDAGView.svelte';
  import AssignmentView from '$lib/views/cnf/AssignmentView.svelte';
  import ImplicationGraphView from '$lib/views/cnf/ImplicationGraphView.svelte';
  import CombTermView from '$lib/views/combinator/TermView.svelte';
  import CombReductionView from '$lib/views/combinator/ReductionView.svelte';
  import CombTypeDerivationView from '$lib/views/combinator/TypeDerivationView.svelte';

  let { data, compact = true }: { data: NodeData; compact?: boolean } = $props();

  // Type-safe trace accessors for CNF views (narrows the union based on solver type)
  function traceAs<T>(trace: unknown): AlgorithmTrace<T> | undefined {
    return trace as AlgorithmTrace<T> | undefined;
  }
</script>

<div class="view-container">
  {#if data.kind === 'formula'}
    {#if data.activeView === 'latex'}
      <LatexView formula={data.formula} {compact} />
    {:else if data.activeView === 'ast-tree'}
      <AstTreeView formula={data.formula} {compact} />
    {:else if data.activeView === 'type-annotation'}
      <TypeView formula={data.formula} {compact} />
    {:else if data.activeView === 'truth-table'}
      <TruthTableView formula={data.formula} {compact} />
    {/if}
  {:else if data.kind === 'cnf'}
    {#if data.activeView === 'clause-list'}
      <ClauseListView
        cnf={data.cnf}
        hornFormula={data.hornFormula}
        trace={traceAs<HornSATState>(data.trace)}
        {compact}
      />
    {:else if data.activeView === 'factor-graph'}
      <FactorGraphView
        hornFormula={data.hornFormula}
        trace={traceAs<HornSATState>(data.trace)}
        {compact}
      />
    {:else if data.activeView === 'resolution-dag'}
      <ResolutionDAGView
        cnf={data.cnf}
        trace={traceAs<ResolutionState>(data.trace)}
        {compact}
      />
    {:else if data.activeView === 'assignment'}
      <AssignmentView
        cnf={data.cnf}
        trace={traceAs<DPLLState>(data.trace)}
        {compact}
      />
    {:else if data.activeView === 'implication-graph'}
      <ImplicationGraphView
        cnf={data.cnf}
        trace={traceAs<TwoSATState>(data.trace)}
        {compact}
      />
    {/if}
  {:else if data.kind === 'combinator'}
    {#if data.activeView === 'term'}
      <CombTermView term={data.term} {compact} />
    {:else if data.activeView === 'reduction'}
      <CombReductionView term={data.term} trace={data.trace} {compact} />
    {:else if data.activeView === 'type-derivation'}
      <CombTypeDerivationView term={data.term} {compact} />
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
