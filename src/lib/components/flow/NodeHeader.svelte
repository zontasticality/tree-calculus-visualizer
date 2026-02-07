<script lang="ts">
  import type { NodeKind, ViewType, CNFSolverType } from '$lib/nodes/types';
  import { getViewsForKind } from '$lib/views/registry';

  let {
    kind,
    activeView,
    focused = false,
    solverType,
    hasHornFormula,
    onViewChange,
    onExpand,
  }: {
    kind: NodeKind;
    activeView: ViewType;
    focused?: boolean;
    solverType?: CNFSolverType;
    hasHornFormula?: boolean;
    onViewChange: (view: ViewType) => void;
    onExpand: () => void;
  } = $props();

  const views = $derived(getViewsForKind(kind, { solverType, hasHornFormula }));
</script>

<div class="node-header">
  <div class="tabs">
    {#each views as view (view.id)}
      <button
        class="tab"
        class:active={activeView === view.id}
        onclick={() => onViewChange(view.id)}
        title={view.label}
        aria-label={view.label}
      >
        <span class="tab-icon">{view.icon}</span>
      </button>
    {/each}
  </div>
  <button class="expand-btn" onclick={onExpand} title={focused ? 'Collapse' : 'Expand'} aria-label={focused ? 'Collapse' : 'Expand'} aria-expanded={focused}>
    {focused ? '⤡' : '⤢'}
  </button>
</div>

<style>
  .node-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.25rem 0.4rem;
    background: #f5f5f5;
    border-bottom: 1px solid #ddd;
    border-radius: 6px 6px 0 0;
    min-height: 28px;
  }

  .tabs {
    display: flex;
    gap: 0.2rem;
  }

  .tab {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
    font-size: 0.9rem;
    color: #666;
    transition: all 0.15s;
  }

  .tab:hover {
    background: #e8e8e8;
  }

  .tab.active {
    background: #fff;
    border-color: #ccc;
    color: #333;
  }

  .tab-icon {
    line-height: 1;
  }

  .expand-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 24px;
    height: 24px;
    padding: 0;
    border: none;
    border-radius: 4px;
    background: transparent;
    cursor: pointer;
    font-size: 1rem;
    color: #888;
    transition: all 0.15s;
  }

  .expand-btn:hover {
    background: #e8e8e8;
    color: #333;
  }
</style>
