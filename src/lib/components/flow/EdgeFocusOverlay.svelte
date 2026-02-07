<script lang="ts">
  import type { TransformEdgeData, NodeData } from '$lib/nodes/types';
  import type { EdgeViewType } from '$lib/views/edge-registry';
  import { getEdgeViewsForTransform } from '$lib/views/edge-registry';
  import EdgeViewContainer from './EdgeViewContainer.svelte';
  import TraceScrubber from '$lib/components/TraceScrubber.svelte';

  let {
    edgeData,
    targetData,
    onClose,
    onTraceStep,
  }: {
    edgeData: TransformEdgeData;
    targetData: NodeData;
    onClose: () => void;
    onTraceStep: (stepIndex: number) => void;
  } = $props();

  const availableViews = $derived(getEdgeViewsForTransform(edgeData.transformType));
  let activeEdgeView = $state<EdgeViewType>('steps');

  // Reset active view when edge/transform changes
  $effect(() => {
    const views = availableViews;
    if (views.length > 0 && !views.some(v => v.id === activeEdgeView)) {
      activeEdgeView = views[0].id;
    }
  });

  const hasTrace = $derived(!!edgeData.trace && edgeData.trace.steps.length > 0);
</script>

<div class="edge-focus-overlay" role="dialog" aria-label="Transform detail view">
  <!-- Header -->
  <header class="overlay-header">
    <div class="header-left">
      <button class="back-btn" onclick={onClose} title="Back to overview">
        ← Back
      </button>
      <h2 class="transform-name">{edgeData.transformLabel}</h2>
      {#if edgeData.result}
        <span class="result-badge" class:sat={edgeData.result === 'SAT'} class:unsat={edgeData.result === 'UNSAT'}>
          {edgeData.result}
        </span>
      {/if}
    </div>
    <div class="view-tabs" role="tablist">
      {#each availableViews as view}
        <button
          class="view-tab"
          class:active={activeEdgeView === view.id}
          onclick={() => activeEdgeView = view.id}
          role="tab"
          aria-selected={activeEdgeView === view.id}
        >
          <span class="tab-icon">{view.icon}</span>
          {view.label}
        </button>
      {/each}
    </div>
  </header>

  <!-- Content -->
  <div class="overlay-content">
    <EdgeViewContainer
      edgeViewType={activeEdgeView}
      transformType={edgeData.transformType}
      trace={edgeData.trace}
      {targetData}
      onStep={onTraceStep}
    />
  </div>

  <!-- Footer: trace scrubber -->
  {#if hasTrace && edgeData.trace}
    <footer class="overlay-footer">
      <TraceScrubber
        trace={edgeData.trace}
        onStep={onTraceStep}
      />
    </footer>
  {/if}
</div>

<style>
  .edge-focus-overlay {
    position: absolute;
    inset: 0;
    z-index: 10;
    display: flex;
    flex-direction: column;
    background: #fff;
  }

  .overlay-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.75rem 1rem;
    border-bottom: 1px solid #ddd;
    background: #fafafa;
    flex-shrink: 0;
  }

  .header-left {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .back-btn {
    padding: 0.35rem 0.75rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #fff;
    cursor: pointer;
    font-size: 0.8rem;
    color: #667eea;
    font-weight: 500;
    transition: all 0.15s;
  }

  .back-btn:hover {
    background: #f0f2ff;
    border-color: #667eea;
  }

  .transform-name {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
    color: #333;
  }

  .result-badge {
    padding: 0.15rem 0.5rem;
    border-radius: 8px;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
  }

  .result-badge.sat {
    background: #e6f9e6;
    color: #2a7e2a;
  }

  .result-badge.unsat {
    background: #fde8e8;
    color: #c33;
  }

  .view-tabs {
    display: flex;
    gap: 0.25rem;
  }

  .view-tab {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.35rem 0.75rem;
    border: 1px solid transparent;
    border-radius: 6px;
    background: none;
    cursor: pointer;
    font-size: 0.8rem;
    color: #666;
    transition: all 0.15s;
  }

  .view-tab:hover {
    background: #f0f2ff;
    color: #333;
  }

  .view-tab.active {
    background: #667eea;
    color: #fff;
    border-color: #667eea;
  }

  .tab-icon {
    font-size: 0.9rem;
  }

  .overlay-content {
    flex: 1;
    min-height: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .overlay-footer {
    flex-shrink: 0;
    padding: 0.75rem 1rem;
    border-top: 1px solid #ddd;
    background: #fafafa;
  }
</style>
