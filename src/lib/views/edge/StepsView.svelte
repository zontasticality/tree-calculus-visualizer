<script lang="ts">
  import type { AlgorithmTrace } from '$lib/transforms/trace';

  let {
    trace,
    onStep,
    compact = false,
  }: {
    trace: AlgorithmTrace<unknown>;
    onStep: (index: number) => void;
    compact?: boolean;
  } = $props();
</script>

<div class="steps-view" class:compact>
  <ol class="step-list">
    {#each trace.steps as step, i}
      <li>
        <button
          class="step-item"
          class:active={i === trace.currentStepIndex}
          class:past={i < trace.currentStepIndex}
          onclick={() => onStep(i)}
        >
          <span class="step-index">{i + 1}</span>
          <span class="step-desc">{step.description}</span>
        </button>
      </li>
    {/each}
  </ol>
</div>

<style>
  .steps-view {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 0.75rem;
  }

  .step-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .step-item {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    width: 100%;
    padding: 0.5rem 0.75rem;
    border: 1px solid transparent;
    border-radius: 6px;
    background: none;
    cursor: pointer;
    text-align: left;
    font-size: 0.85rem;
    color: #666;
    transition: all 0.15s;
  }

  .step-item:hover {
    background: #f0f2ff;
    border-color: #dde;
  }

  .step-item.active {
    background: #eef0ff;
    border-color: #667eea;
    color: #333;
    font-weight: 500;
  }

  .step-item.past {
    color: #999;
  }

  .step-index {
    flex-shrink: 0;
    width: 1.8rem;
    height: 1.8rem;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    background: #f0f0f0;
    font-size: 0.7rem;
    font-weight: 600;
    color: #888;
  }

  .step-item.active .step-index {
    background: #667eea;
    color: #fff;
  }

  .step-desc {
    flex: 1;
    line-height: 1.4;
  }

  .compact .step-item {
    padding: 0.3rem 0.5rem;
    font-size: 0.75rem;
  }

  .compact .step-index {
    width: 1.4rem;
    height: 1.4rem;
    font-size: 0.6rem;
  }
</style>
