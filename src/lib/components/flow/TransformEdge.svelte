<script lang="ts">
  import { BaseEdge, EdgeLabel, getBezierPath, type EdgeProps } from '@xyflow/svelte';
  import type { TransformEdgeData } from '$lib/nodes/types';
  import { getNodeCallbacks } from './context';

  let {
    id,
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourcePosition,
    targetPosition,
    data,
    markerEnd,
    selected = false,
  }: EdgeProps & { data: TransformEdgeData; selected?: boolean } = $props();

  const callbacks = getNodeCallbacks();

  const [path, labelX, labelY] = $derived(
    getBezierPath({ sourceX, sourceY, targetX, targetY, sourcePosition, targetPosition })
  );

  const stepLabel = $derived(
    data.trace && data.trace.steps.length > 0
      ? `${data.trace.currentStepIndex + 1}/${data.trace.steps.length}`
      : null
  );

  function handleClick() {
    callbacks.onEdgeSelect(id);
  }

  function handleDblClick(e: MouseEvent) {
    e.stopPropagation();
    callbacks.onEdgeExpand(id);
  }
</script>

<BaseEdge {id} {path} {markerEnd} style={selected ? 'stroke: #667eea; stroke-width: 2.5;' : ''} />
<EdgeLabel x={labelX} y={labelY}>
  <div class="edge-pill" class:selected onclick={handleClick} ondblclick={handleDblClick} onkeydown={(e) => e.key === 'Enter' && handleClick()} role="button" tabindex="0">
    <span class="edge-label-text">{data.transformLabel}</span>
    {#if data.result}
      <span class="edge-badge" class:sat={data.result === 'SAT'} class:unsat={data.result === 'UNSAT'}>
        {data.result}
      </span>
    {/if}
    {#if stepLabel}
      <span class="edge-steps">{stepLabel}</span>
    {/if}
  </div>
</EdgeLabel>

<style>
  .edge-pill {
    display: flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0.2rem 0.5rem;
    background: #fff;
    border: 1px solid #ccc;
    border-radius: 12px;
    font-size: 0.7rem;
    color: #444;
    cursor: pointer;
    white-space: nowrap;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.08);
    transition: all 0.15s;
  }

  .edge-pill:hover {
    border-color: #667eea;
    box-shadow: 0 1px 6px rgba(102, 126, 234, 0.15);
  }

  .edge-pill.selected {
    border-color: #667eea;
    background: #f0f2ff;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
  }

  .edge-label-text {
    font-weight: 500;
  }

  .edge-badge {
    padding: 0.05rem 0.3rem;
    border-radius: 6px;
    font-size: 0.6rem;
    font-weight: 600;
    text-transform: uppercase;
    letter-spacing: 0.03em;
  }

  .edge-badge.sat {
    background: #e6f9e6;
    color: #2a7e2a;
  }

  .edge-badge.unsat {
    background: #fde8e8;
    color: #c33;
  }

  .edge-steps {
    font-size: 0.6rem;
    color: #888;
    font-variant-numeric: tabular-nums;
  }
</style>
