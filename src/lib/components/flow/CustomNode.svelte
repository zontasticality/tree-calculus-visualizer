<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeData, ViewType } from '$lib/nodes/types';
  import NodeHeader from './NodeHeader.svelte';
  import ViewContainer from './ViewContainer.svelte';
  import TraceScrubber from '$lib/components/TraceScrubber.svelte';

  let {
    id,
    data,
    selected = false,
  }: {
    id: string;
    data: NodeData;
    selected?: boolean;
  } = $props();

  const isFocused = $derived(data.focused ?? false);
  const hasTrace = $derived(
    (data.kind === 'cnf' || data.kind === 'combinator') && !!data.trace
  );

  function handleViewChange(view: ViewType) {
    data.onViewChange?.(id, view);
  }

  function handleExpand() {
    data.onExpand?.(id);
  }
</script>

<div class="custom-node" class:selected class:focused={isFocused}>
  <Handle type="target" position={Position.Left} />

  <NodeHeader
    kind={data.kind}
    activeView={data.activeView}
    focused={isFocused}
    onViewChange={handleViewChange}
    onExpand={handleExpand}
  />

  <div class="node-content">
    <ViewContainer {data} compact={!isFocused} />
  </div>

  {#if isFocused && hasTrace && (data.kind === 'cnf' || data.kind === 'combinator') && data.trace}
    <div class="node-footer">
      <TraceScrubber
        trace={data.trace}
        onStep={(i) => {
          if (data.kind === 'cnf' || data.kind === 'combinator') {
            data.onTraceStep?.(id, i);
          }
        }}
      />
    </div>
  {/if}

  <Handle type="source" position={Position.Right} />
</div>

<style>
  .custom-node {
    display: flex;
    flex-direction: column;
    min-width: 180px;
    max-width: 280px;
    min-height: 100px;
    max-height: 200px;
    background: #fff;
    border: 2px solid #ddd;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
    overflow: visible;
  }

  .custom-node.focused {
    min-width: unset;
    max-width: unset;
    min-height: unset;
    max-height: unset;
    width: 100%;
    height: 100%;
    border-color: #667eea;
    box-shadow: 0 4px 20px rgba(102, 126, 234, 0.2);
  }

  .custom-node.selected {
    border-color: #667eea;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.3);
  }

  .node-content {
    flex: 1;
    min-height: 0;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }

  .node-footer {
    border-top: 1px solid #ddd;
    padding: 0.5rem;
  }

  :global(.custom-node .svelte-flow__handle) {
    width: 10px;
    height: 10px;
    background: #667eea;
    border: 2px solid #fff;
  }

  :global(.custom-node .svelte-flow__handle-left) {
    left: -6px;
  }

  :global(.custom-node .svelte-flow__handle-right) {
    right: -6px;
  }
</style>
