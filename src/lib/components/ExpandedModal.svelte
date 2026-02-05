<script lang="ts">
  import type { NodeData } from '$lib/nodes/types';
  import ViewContainer from './flow/ViewContainer.svelte';
  import NodeHeader from './flow/NodeHeader.svelte';
  import TraceScrubber from './TraceScrubber.svelte';
  import type { ViewType } from '$lib/nodes/types';

  let {
    data,
    onClose,
    onViewChange,
    onTraceStep,
  }: {
    data: NodeData;
    onClose: () => void;
    onViewChange: (view: ViewType) => void;
    onTraceStep?: (index: number) => void;
  } = $props();

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Escape') {
      onClose();
    }
  }

  function handleBackdropClick(e: MouseEvent) {
    if (e.target === e.currentTarget) {
      onClose();
    }
  }
</script>

<svelte:window onkeydown={handleKeydown} />

<!-- svelte-ignore a11y_click_events_have_key_events a11y_interactive_supports_focus -->
<div class="modal-backdrop" onclick={handleBackdropClick} role="dialog" aria-modal="true" tabindex="-1">
  <div class="modal-container">
    <div class="modal-header">
      <NodeHeader
        kind={data.kind}
        activeView={data.activeView}
        onViewChange={onViewChange}
        onExpand={onClose}
      />
      <button class="close-btn" onclick={onClose} title="Close">×</button>
    </div>

    <div class="modal-content">
      <ViewContainer {data} compact={false} />
    </div>

    {#if data.kind === 'cnf' && data.trace}
      <div class="modal-footer">
        <TraceScrubber
          trace={data.trace}
          onStep={(i) => onTraceStep?.(i)}
        />
      </div>
    {/if}
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    padding: 2rem;
  }

  .modal-container {
    display: flex;
    flex-direction: column;
    width: 100%;
    max-width: 800px;
    max-height: 90vh;
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0.5rem 0.5rem 0.5rem 0;
    border-bottom: 1px solid #ddd;
  }

  .modal-header :global(.node-header) {
    flex: 1;
    border: none;
    border-radius: 0;
  }

  .close-btn {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: none;
    border-radius: 6px;
    background: transparent;
    cursor: pointer;
    font-size: 1.5rem;
    color: #666;
    transition: all 0.15s;
  }

  .close-btn:hover {
    background: #f0f0f0;
    color: #333;
  }

  .modal-content {
    flex: 1;
    min-height: 300px;
    overflow: auto;
    padding: 1rem;
  }

  .modal-footer {
    border-top: 1px solid #ddd;
    padding: 0.75rem;
  }
</style>
