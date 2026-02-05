<script lang="ts">
  import type { CNF, HornFormula, HornClause } from '$lib/ast/horn';
  import { classifyHornClause, hornClauseToTexImplication } from '$lib/ast/horn';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import type { HornSATState } from '$lib/nodes/types';
  import katex from 'katex';

  let {
    cnf,
    hornFormula,
    trace,
    compact = false,
  }: {
    cnf: CNF;
    hornFormula?: HornFormula;
    trace?: AlgorithmTrace<HornSATState>;
    compact?: boolean;
  } = $props();

  interface ClauseEntry {
    tex: string;
    type: string;
    index: number;
  }

  const clauseEntries = $derived.by((): ClauseEntry[] => {
    if (hornFormula) {
      return hornFormula.map((clause, i) => ({
        tex: katex.renderToString(hornClauseToTexImplication(clause), { throwOnError: false }),
        type: classifyHornClause(clause),
        index: i,
      }));
    }
    // Generic CNF display
    return cnf.map((clause, i) => {
      const literals = clause.map(l =>
        l.polarity === 'positive' ? l.name : `\\neg ${l.name}`
      ).join(' \\lor ');
      return {
        tex: katex.renderToString(literals || '\\bot', { throwOnError: false }),
        type: 'clause',
        index: i,
      };
    });
  });

  const currentStep = $derived(trace?.steps[trace.currentStepIndex]);
  const firedRules = $derived(currentStep?.state.firedRules ?? []);
</script>

<div class="clause-list-view" class:compact>
  {#each clauseEntries as entry (entry.index)}
    <div
      class="clause-item"
      class:fired={firedRules.includes(entry.index)}
    >
      <span class="clause-tex">{@html entry.tex}</span>
      <span class="clause-type type-{entry.type}">{entry.type}</span>
    </div>
  {/each}
</div>

<style>
  .clause-list-view {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.5rem;
    overflow: auto;
  }

  .clause-list-view.compact {
    gap: 0.15rem;
    padding: 0.25rem;
    font-size: 0.8rem;
  }

  .clause-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.25rem 0.4rem;
    border-radius: 4px;
    background: #fafafa;
    border: 1px solid #eee;
    transition: background 0.15s;
  }

  .clause-item.fired {
    background: #e8f5e9;
    border-color: #a5d6a7;
  }

  .clause-tex {
    font-size: 0.85rem;
    overflow-x: auto;
    min-width: 0;
  }

  .compact .clause-tex {
    font-size: 0.75rem;
  }

  .clause-type {
    font-size: 0.65rem;
    padding: 0.1rem 0.3rem;
    border-radius: 6px;
    font-weight: 600;
    text-transform: uppercase;
    white-space: nowrap;
    flex-shrink: 0;
  }

  .type-fact {
    background: #e3f2fd;
    color: #1565c0;
  }

  .type-rule {
    background: #f3e5f5;
    color: #7b1fa2;
  }

  .type-goal {
    background: #fce4ec;
    color: #c62828;
  }

  .type-clause {
    background: #e0e0e0;
    color: #616161;
  }
</style>
