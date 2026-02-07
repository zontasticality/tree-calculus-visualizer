<script lang="ts">
  import type { EdgeViewType } from '$lib/views/edge-registry';
  import type { TransformType } from '$lib/transforms/types';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import type { NodeData, HornSATState, ResolutionState, DPLLState, TwoSATState } from '$lib/nodes/types';

  import StepsView from '$lib/views/edge/StepsView.svelte';
  import FactorGraphView from '$lib/views/cnf/FactorGraphView.svelte';
  import ClauseListView from '$lib/views/cnf/ClauseListView.svelte';
  import ResolutionDAGView from '$lib/views/cnf/ResolutionDAGView.svelte';
  import AssignmentView from '$lib/views/cnf/AssignmentView.svelte';
  import ImplicationGraphView from '$lib/views/cnf/ImplicationGraphView.svelte';

  let {
    edgeViewType,
    transformType,
    trace,
    targetData,
    onStep,
  }: {
    edgeViewType: EdgeViewType;
    transformType: TransformType;
    trace?: AlgorithmTrace<unknown>;
    targetData: NodeData;
    onStep: (index: number) => void;
  } = $props();

  function traceAs<T>(t: unknown): AlgorithmTrace<T> | undefined {
    return t as AlgorithmTrace<T> | undefined;
  }
</script>

<div class="edge-view-container">
  {#if edgeViewType === 'steps' && trace}
    <StepsView {trace} {onStep} />
  {:else if edgeViewType === 'graph' && transformType === 'hornsat' && targetData.kind === 'cnf'}
    <FactorGraphView
      hornFormula={targetData.hornFormula}
      trace={traceAs<HornSATState>(trace)}
      compact={false}
    />
  {:else if edgeViewType === 'graph' && transformType === 'two-sat' && targetData.kind === 'cnf'}
    <ImplicationGraphView
      cnf={targetData.cnf}
      trace={traceAs<TwoSATState>(trace)}
      compact={false}
    />
  {:else if edgeViewType === 'clauses' && transformType === 'hornsat' && targetData.kind === 'cnf'}
    <ClauseListView
      cnf={targetData.cnf}
      hornFormula={targetData.hornFormula}
      trace={traceAs<HornSATState>(trace)}
      compact={false}
    />
  {:else if edgeViewType === 'proof' && transformType === 'resolution' && targetData.kind === 'cnf'}
    <ResolutionDAGView
      cnf={targetData.cnf}
      trace={traceAs<ResolutionState>(trace)}
      compact={false}
    />
  {:else if edgeViewType === 'assignment' && transformType === 'dpll' && targetData.kind === 'cnf'}
    <AssignmentView
      cnf={targetData.cnf}
      trace={traceAs<DPLLState>(trace)}
      compact={false}
    />
  {:else}
    <div class="empty-view">
      <p>No visualization available</p>
    </div>
  {/if}
</div>

<style>
  .edge-view-container {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: auto;
  }

  .empty-view {
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 1;
    color: #999;
    font-size: 0.9rem;
  }
</style>
