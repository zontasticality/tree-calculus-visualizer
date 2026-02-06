<script lang="ts">
  import type { Prop } from '$lib/ast/propositional';
  import { getVars, evaluate, generateAssignments, toTex } from '$lib/ast/propositional';
  import katex from 'katex';

  let { formula, compact = false }: { formula: Prop; compact?: boolean } = $props();

  const MAX_VARS_WITHOUT_PAGINATION = 10;
  const ROWS_PER_PAGE = 32;

  let currentPage = $state(0);

  // Get sorted variable names
  const variables = $derived.by(() => {
    const vars = getVars(formula);
    return [...vars].sort();
  });

  // Generate all assignments
  const allAssignments = $derived.by(() => {
    return generateAssignments(variables);
  });

  // Calculate pagination
  const needsPagination = $derived(variables.length > MAX_VARS_WITHOUT_PAGINATION);
  const totalPages = $derived(Math.ceil(allAssignments.length / ROWS_PER_PAGE));
  const displayedAssignments = $derived.by(() => {
    if (!needsPagination) return allAssignments;
    const start = currentPage * ROWS_PER_PAGE;
    return allAssignments.slice(start, start + ROWS_PER_PAGE);
  });

  // Evaluate formula for each assignment
  const results = $derived.by(() => {
    return displayedAssignments.map(assignment => ({
      assignment,
      result: evaluate(formula, assignment)
    }));
  });

  // Count satisfying assignments
  const satisfyingCount = $derived.by(() => {
    return allAssignments.filter(a => evaluate(formula, a)).length;
  });

  // Render formula header as KaTeX
  const formulaHeader = $derived.by(() => {
    const tex = toTex(formula);
    return katex.renderToString(tex, { throwOnError: false });
  });

  function prevPage() {
    if (currentPage > 0) currentPage--;
  }

  function nextPage() {
    if (currentPage < totalPages - 1) currentPage++;
  }
</script>

<div class="truth-table-view" class:compact>
  {#if variables.length === 0}
    <div class="empty-state">
      <p>No variables in formula</p>
      <p class="result">Result: {evaluate(formula, new Map()) ? 'True' : 'False'}</p>
    </div>
  {:else if variables.length > 15}
    <div class="too-many-vars">
      <p>Too many variables ({variables.length}) for truth table display.</p>
      <p>Maximum supported: 15 variables (32,768 rows)</p>
    </div>
  {:else}
    <div class="table-container">
      <table>
        <thead>
          <tr>
            {#each variables as v}
              <th class="var-col">{v}</th>
            {/each}
            <th class="result-col">{@html formulaHeader}</th>
          </tr>
        </thead>
        <tbody>
          {#each results as { assignment, result }}
            <tr class:satisfying={result}>
              {#each variables as v}
                <td class="var-col">{assignment.get(v) ? 'T' : 'F'}</td>
              {/each}
              <td class="result-col" class:true-val={result} class:false-val={!result}>
                {result ? 'T' : 'F'}
              </td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div class="footer">
      <span class="stats">
        {satisfyingCount} / {allAssignments.length} satisfying
      </span>
      {#if needsPagination}
        <div class="pagination">
          <button onclick={prevPage} disabled={currentPage === 0}>Prev</button>
          <span>Page {currentPage + 1} / {totalPages}</span>
          <button onclick={nextPage} disabled={currentPage >= totalPages - 1}>Next</button>
        </div>
      {/if}
    </div>
  {/if}
</div>

<style>
  .truth-table-view {
    display: flex;
    flex-direction: column;
    padding: 0.5rem;
    overflow: hidden;
    height: 100%;
  }

  .empty-state, .too-many-vars {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    height: 100%;
    color: var(--color-text-muted, #666);
    text-align: center;
  }

  .result {
    font-weight: bold;
    margin-top: 0.5rem;
  }

  .table-container {
    flex: 1;
    overflow: auto;
    min-height: 0;
  }

  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 0.75rem;
    font-family: monospace;
  }

  .compact table {
    font-size: 0.65rem;
  }

  th, td {
    padding: 0.25rem 0.5rem;
    text-align: center;
    border: 1px solid var(--color-border, #ddd);
  }

  th {
    background: var(--color-bg-secondary, #f5f5f5);
    font-weight: bold;
    position: sticky;
    top: 0;
    z-index: 1;
  }

  .var-col {
    min-width: 2rem;
  }

  .result-col {
    background: var(--color-bg-tertiary, #f0f0f0);
    font-weight: bold;
  }

  th.result-col :global(.katex) {
    font-size: 0.7em;
  }

  tr.satisfying {
    background: var(--color-success-bg, #e8f5e9);
  }

  .true-val {
    color: var(--color-success, #2e7d32);
  }

  .false-val {
    color: var(--color-error, #c62828);
  }

  .footer {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding-top: 0.5rem;
    font-size: 0.7rem;
    color: var(--color-text-muted, #666);
    border-top: 1px solid var(--color-border, #ddd);
    margin-top: 0.5rem;
  }

  .stats {
    font-weight: 500;
  }

  .pagination {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .pagination button {
    padding: 0.25rem 0.5rem;
    font-size: 0.65rem;
    cursor: pointer;
    background: var(--color-bg-secondary, #f5f5f5);
    border: 1px solid var(--color-border, #ddd);
    border-radius: 3px;
  }

  .pagination button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .pagination button:hover:not(:disabled) {
    background: var(--color-bg-tertiary, #e0e0e0);
  }
</style>
