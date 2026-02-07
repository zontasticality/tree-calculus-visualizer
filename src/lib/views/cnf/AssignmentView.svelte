<script lang="ts">
  import type { CNF, Clause } from '$lib/ast/horn';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import type { DPLLState } from '$lib/nodes/types';

  let {
    cnf,
    trace,
    compact = false
  }: {
    cnf: CNF;
    trace?: AlgorithmTrace<DPLLState>;
    compact?: boolean;
  } = $props();

  // Get current state from trace
  const currentState = $derived.by(() => {
    if (!trace || trace.steps.length === 0) return null;
    return trace.steps[trace.currentStepIndex]?.state ?? null;
  });

  // Get all variables
  const allVariables = $derived.by(() => {
    const vars = new Set<string>();
    for (const clause of cnf) {
      for (const lit of clause) {
        vars.add(lit.name);
      }
    }
    return [...vars].sort();
  });

  // Current assignment
  const assignment = $derived.by(() => {
    if (!currentState?.assignment) return new Map<string, boolean>();
    return currentState.assignment;
  });

  // Decision stack
  const decisionStack = $derived.by(() => {
    if (!currentState?.decisionStack) return [];
    return currentState.decisionStack;
  });

  // Format clause for display
  function clauseStr(clause: Clause): string {
    if (clause.length === 0) return '[]';
    return clause.map(l => `${l.polarity === 'negative' ? '~' : ''}${l.name}`).join(' | ');
  }

  // Check if a clause is satisfied under current assignment
  function isClauseSatisfied(clause: Clause): boolean | null {
    let hasUnassigned = false;

    for (const lit of clause) {
      const value = assignment.get(lit.name);
      if (value === undefined) {
        hasUnassigned = true;
      } else {
        const litValue = lit.polarity === 'positive' ? value : !value;
        if (litValue) return true; // Satisfied
      }
    }

    return hasUnassigned ? null : false; // Undetermined or unsatisfied
  }
</script>

<div class="assignment-view" class:compact>
  {#if !trace}
    <div class="no-trace">
      <p>Run DPLL to see assignments</p>
      <p class="hint">Apply DPLL transform to this CNF</p>
    </div>
  {:else}
    <div class="content">
      <div class="step-info">
        {trace.steps[trace.currentStepIndex]?.description ?? ''}
      </div>

      <div class="sections">
        <div class="section">
          <h4>Variables</h4>
          <div class="variables">
            {#each allVariables as v}
              {@const value = assignment.get(v)}
              <div class="variable" class:assigned={value !== undefined}>
                <span class="var-name">{v}</span>
                <span class="var-value" class:true-val={value === true} class:false-val={value === false}>
                  {value === undefined ? '?' : value ? 'T' : 'F'}
                </span>
              </div>
            {/each}
          </div>
        </div>

        {#if decisionStack.length > 0}
          <div class="section">
            <h4>Decision Stack</h4>
            <div class="stack">
              {#each decisionStack as entry, i}
                <div class="stack-entry" class:decision={entry.isDecision} class:propagation={!entry.isDecision}>
                  <span class="level">[{entry.level}]</span>
                  <span class="assignment">{entry.variable}={entry.value ? 'T' : 'F'}</span>
                  <span class="type">{entry.isDecision ? 'decision' : 'prop'}</span>
                </div>
              {/each}
            </div>
          </div>
        {/if}

        <div class="section">
          <h4>Clauses</h4>
          <div class="clauses">
            {#each cnf as clause, i}
              {@const status = isClauseSatisfied(clause)}
              <div
                class="clause"
                class:satisfied={status === true}
                class:unsatisfied={status === false}
                class:pending={status === null}
              >
                <span class="clause-index">[{i}]</span>
                <span class="clause-text">{clauseStr(clause)}</span>
                <span class="clause-status">
                  {status === true ? 'SAT' : status === false ? 'UNSAT' : '...'}
                </span>
              </div>
            {/each}
          </div>
        </div>
      </div>

      {#if currentState && currentState.satisfiable !== null}
        <div class="result" class:sat={currentState.satisfiable} class:unsat={!currentState.satisfiable}>
          {currentState.satisfiable ? 'SATISFIABLE' : 'UNSATISFIABLE'}
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .assignment-view {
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

  .no-trace {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--color-text-muted, #666);
    text-align: center;
  }

  .hint {
    font-size: 0.65rem;
    margin-top: 0.25rem;
    opacity: 0.7;
  }

  .content {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    height: 100%;
  }

  .step-info {
    padding: 0.25rem 0.5rem;
    background: var(--color-bg-secondary, #f5f5f5);
    border-radius: 3px;
    font-family: monospace;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .sections {
    flex: 1;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .section h4 {
    margin: 0 0 0.25rem 0;
    font-size: 0.7rem;
    color: var(--color-text-muted, #666);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .variables {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }

  .variable {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    padding: 0.125rem 0.375rem;
    border-radius: 3px;
    font-family: monospace;
    background: var(--color-bg-tertiary, #e0e0e0);
  }

  .variable.assigned {
    background: var(--color-bg-secondary, #f5f5f5);
  }

  .var-name {
    font-weight: 500;
  }

  .var-value {
    font-weight: bold;
  }

  .var-value.true-val {
    color: var(--color-success, #2e7d32);
  }

  .var-value.false-val {
    color: var(--color-error, #c62828);
  }

  .stack {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .stack-entry {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.125rem 0.25rem;
    font-family: monospace;
    border-radius: 2px;
  }

  .stack-entry.decision {
    background: var(--color-primary-bg, #e3f2fd);
  }

  .stack-entry.propagation {
    background: var(--color-warning-bg, #fff8e1);
  }

  .level {
    color: var(--color-text-muted, #666);
    min-width: 1.5rem;
  }

  .assignment {
    font-weight: 500;
  }

  .type {
    font-size: 0.6rem;
    color: var(--color-text-muted, #999);
  }

  .clauses {
    display: flex;
    flex-direction: column;
    gap: 0.125rem;
  }

  .clause {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.125rem 0.25rem;
    font-family: monospace;
    border-radius: 2px;
  }

  .clause.satisfied {
    background: var(--color-success-bg, #e8f5e9);
  }

  .clause.unsatisfied {
    background: var(--color-error-bg, #ffebee);
  }

  .clause.pending {
    background: var(--color-bg-secondary, #f5f5f5);
  }

  .clause-index {
    color: var(--color-text-muted, #666);
    min-width: 2rem;
  }

  .clause-text {
    flex: 1;
  }

  .clause-status {
    font-size: 0.6rem;
    font-weight: 500;
  }

  .satisfied .clause-status {
    color: var(--color-success, #2e7d32);
  }

  .unsatisfied .clause-status {
    color: var(--color-error, #c62828);
  }

  .result {
    text-align: center;
    padding: 0.5rem;
    border-radius: 3px;
    font-weight: bold;
  }

  .result.sat {
    background: var(--color-success-bg, #e8f5e9);
    color: var(--color-success, #2e7d32);
  }

  .result.unsat {
    background: var(--color-error-bg, #ffebee);
    color: var(--color-error, #c62828);
  }
</style>
