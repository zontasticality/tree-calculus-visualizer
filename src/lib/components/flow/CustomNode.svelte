<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { NodeData, ViewType } from '$lib/nodes/types';
  import NodeHeader from './NodeHeader.svelte';
  import ViewContainer from './ViewContainer.svelte';

  let {
    data,
    selected = false,
    onExpand,
    onViewChange,
  }: {
    data: NodeData;
    selected?: boolean;
    onExpand?: () => void;
    onViewChange?: (view: ViewType) => void;
  } = $props();

  function handleViewChange(view: ViewType) {
    onViewChange?.(view);
  }

  function handleExpand() {
    onExpand?.();
  }
</script>

<div class="custom-node" class:selected>
  <Handle type="target" position={Position.Left} />

  <NodeHeader
    kind={data.kind}
    activeView={data.activeView}
    onViewChange={handleViewChange}
    onExpand={handleExpand}
  />

  <div class="node-content">
    <ViewContainer {data} compact={true} />
  </div>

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
    overflow: hidden;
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
