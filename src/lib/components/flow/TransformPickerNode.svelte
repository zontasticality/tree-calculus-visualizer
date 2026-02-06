<script lang="ts">
  import { Handle, Position } from '@xyflow/svelte';
  import type { TransformDefinition } from '$lib/transforms/types';

  let {
    id,
    data,
  }: {
    id: string;
    data: {
      transforms: TransformDefinition[];
      onSelect: (nodeId: string, transform: TransformDefinition) => void;
      onCancel: (nodeId: string) => void;
    };
  } = $props();
</script>

<div class="picker-node">
  <Handle type="target" position={Position.Left} />
  <div class="picker-header">Transform</div>
  <div class="picker-options">
    {#each data.transforms as transform}
      <button class="picker-btn" onclick={() => data.onSelect(id, transform)}>
        {transform.label}
        <span class="picker-desc">{transform.description}</span>
      </button>
    {/each}
  </div>
  <button class="picker-cancel" onclick={() => data.onCancel(id)}>Cancel</button>
</div>

<style>
  .picker-node {
    background: #fff;
    border: 2px solid #667eea;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    min-width: 160px;
    overflow: hidden;
  }

  .picker-header {
    padding: 0.4rem 0.6rem;
    font-size: 0.7rem;
    font-weight: 600;
    color: #667eea;
    text-transform: uppercase;
    background: #f0f4ff;
    border-bottom: 1px solid #e0e8ff;
  }

  .picker-options {
    display: flex;
    flex-direction: column;
  }

  .picker-btn {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    padding: 0.5rem 0.6rem;
    border: none;
    background: transparent;
    cursor: pointer;
    text-align: left;
    font-size: 0.85rem;
    color: #333;
    transition: background 0.1s;
  }

  .picker-btn:hover {
    background: #f0f4ff;
  }

  .picker-desc {
    font-size: 0.7rem;
    color: #888;
    margin-top: 0.1rem;
  }

  .picker-cancel {
    width: 100%;
    padding: 0.4rem 0.6rem;
    border: none;
    border-top: 1px solid #eee;
    background: #fafafa;
    cursor: pointer;
    font-size: 0.8rem;
    color: #888;
    transition: background 0.1s;
  }

  .picker-cancel:hover {
    background: #f0f0f0;
    color: #666;
  }
</style>
