<script lang="ts">
  import type { CombTerm, ReductionStep } from '$lib/ast/combinator';
  import { combToTex, combToStringCompact, reduceToNormalForm, isNormalForm } from '$lib/ast/combinator';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import type { CombinatorReductionState } from '$lib/nodes/types';
  import katex from 'katex';

  let {
    term,
    trace,
    compact = false
  }: {
    term: CombTerm;
    trace?: AlgorithmTrace<CombinatorReductionState>;
    compact?: boolean;
  } = $props();

  // Compute reduction steps if no trace provided
  const reduction = $derived.by(() => {
    return reduceToNormalForm(term, 50);
  });

  // Current state from trace or computed
  const currentState = $derived.by(() => {
    if (trace && trace.steps.length > 0) {
      return trace.steps[trace.currentStepIndex]?.state ?? null;
    }
    return null;
  });

  // Steps to display
  const steps = $derived.by(() => {
    if (currentState?.steps) return currentState.steps;
    return reduction.steps;
  });

  // Result term
  const resultTerm = $derived.by(() => {
    if (currentState?.term) return currentState.term;
    return reduction.result;
  });

  // Is in normal form
  const inNormalForm = $derived.by(() => {
    if (currentState) return currentState.normalForm;
    return isNormalForm(reduction.result);
  });

  // Render term as KaTeX
  function renderTex(t: CombTerm): string {
    return katex.renderToString(combToTex(t), { throwOnError: false });
  }

  // Get rule description
  function ruleDescription(rule: 'I' | 'K' | 'S'): string {
    switch (rule) {
      case 'I': return 'I x -> x';
      case 'K': return 'K x y -> x';
      case 'S': return 'S f g x -> f x (g x)';
    }
  }
</script>

<div class="reduction-view" class:compact>
  <div class="initial">
    <span class="label">Initial:</span>
    <span class="term">{@html renderTex(term)}</span>
  </div>

  {#if steps.length === 0}
    <div class="no-steps">Already in normal form</div>
  {:else}
    <div class="steps-container">
      {#each steps as step, i}
        <div class="step">
          <span class="step-num">{i + 1}.</span>
          <span class="rule" title={ruleDescription(step.rule)}>{step.rule}</span>
          <span class="arrow">-></span>
          <span class="term">{@html renderTex(step.after)}</span>
        </div>
      {/each}
    </div>
  {/if}

  <div class="result" class:normal-form={inNormalForm}>
    <span class="label">{inNormalForm ? 'Normal form:' : 'After 50 steps:'}</span>
    <span class="term">{@html renderTex(resultTerm)}</span>
  </div>

  {#if steps.length > 0}
    <div class="stats">
      {steps.length} reduction step{steps.length === 1 ? '' : 's'}
    </div>
  {/if}
</div>

<style>
  .reduction-view {
    display: flex;
    flex-direction: column;
    padding: 0.5rem;
    overflow: hidden;
    height: 100%;
    font-size: 0.75rem;
  }

  .compact {
    font-size: 0.65rem;
  }

  .initial, .result {
    padding: 0.25rem 0.5rem;
    background: var(--color-bg-secondary, #f5f5f5);
    border-radius: 3px;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex-wrap: wrap;
  }

  .result {
    margin-top: auto;
  }

  .result.normal-form {
    background: var(--color-success-bg, #e8f5e9);
  }

  .label {
    font-weight: 500;
    color: var(--color-text-muted, #666);
    white-space: nowrap;
  }

  .term {
    font-family: serif;
  }

  .no-steps {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: var(--color-text-muted, #666);
    font-style: italic;
  }

  .steps-container {
    flex: 1;
    overflow-y: auto;
    margin: 0.5rem 0;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .step {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.125rem 0.25rem;
    border-radius: 2px;
  }

  .step:hover {
    background: var(--color-bg-tertiary, #f0f0f0);
  }

  .step-num {
    color: var(--color-text-muted, #999);
    min-width: 1.5rem;
    text-align: right;
  }

  .rule {
    font-family: monospace;
    font-weight: bold;
    min-width: 1rem;
    padding: 0.125rem 0.25rem;
    background: var(--color-primary-bg, #e3f2fd);
    border-radius: 2px;
    cursor: help;
  }

  .arrow {
    color: var(--color-text-muted, #999);
  }

  .stats {
    font-size: 0.65rem;
    color: var(--color-text-muted, #666);
    text-align: center;
    padding-top: 0.25rem;
    border-top: 1px solid var(--color-border, #ddd);
    margin-top: 0.5rem;
  }
</style>
