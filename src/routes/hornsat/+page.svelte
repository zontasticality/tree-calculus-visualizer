<script lang="ts">
  import { parseProp, type ParseResult } from '$lib/parser/lezer-bridge';
  import { parser } from '$lib/parser/propositional.grammar';
  import { toTex } from '$lib/ast/propositional';
  import {
    isHornFormula,
    hornClauseToTexImplication,
    classifyHornClause,
    type HornFormula,
    type HornClause,
    type ValidationResult
  } from '$lib/ast/horn';
  import { hornToGraph } from '$lib/graph/horn-to-graph';
  import { solveHornSAT, type SolverResult } from '$lib/solver/hornsat';
  import type { HypergraphData } from '$lib/graph/types';
  import katex from 'katex';
  import CodeMirrorEditor from '$lib/components/CodeMirrorEditor.svelte';
  import { propLanguageSupport } from '$lib/parser/prop-language';
  import Hypergraph from '$lib/components/Hypergraph.svelte';

  const presets = [
    { name: 'Simple Chain',    formula: '(P) & (!P | Q) & (!Q | R)',                             desc: 'Linear propagation P→Q→R' },
    { name: 'Diamond',         formula: '(A) & (!A | B) & (!A | C) & (!B | !C | D)',             desc: 'A splits, B∧C merge to D' },
    { name: 'Goal Refutation', formula: '(P) & (!P | Q) & (!Q)',                                 desc: 'Unsatisfiable — goal triggered' },
    { name: 'Multiple Facts',  formula: '(A) & (B) & (!A | !B | C) & (!C | D)',                  desc: 'Two facts feed a junction' },
    { name: 'Long Chain',      formula: '(A) & (!A | B) & (!B | C) & (!C | D) & (!D | E)',       desc: '5-step linear chain' },
    { name: 'Disjoint',        formula: '(P) & (Q) & (!P | R) & (!Q | S)',                       desc: 'Two independent subgraphs' },
    { name: 'Merge',           formula: '(A) & (B) & (!A | C) & (!B | C) & (!C | D)',            desc: 'Two paths converge at C' },
    { name: 'Contradiction',   formula: '(P) & (!P)',                                             desc: 'Immediate goal contradiction' },
  ];

  let input = $state('(P) & (!P | Q) & (!Q | R)');
  let activePreset = $state<string | null>('Simple Chain');
  let parseResult: ParseResult | null = $state(null);
  let texHtml = $state('');
  let hornResult: ValidationResult<HornFormula> | null = $state(null);
  let clauseEntries: { tex: string; type: string; clause: HornClause }[] = $state([]);
  let graphData: HypergraphData | null = $state(null);
  let solverResult: SolverResult | null = $state(null);
  let currentStep = $state(0);
  let isPlaying = $state(false);
  let playInterval: ReturnType<typeof setInterval> | null = null;

  const language = propLanguageSupport();

  function handleInput(value: string) {
    input = value;
    activePreset = null;

    const tree = parser.parse(input);
    parseResult = parseProp(input, tree);

    if (parseResult.ok) {
      const tex = toTex(parseResult.value);
      texHtml = katex.renderToString(tex, {
        throwOnError: false,
        displayMode: true
      });

      // Validate Horn
      hornResult = isHornFormula(parseResult.value);
      if (hornResult.ok) {
        clauseEntries = hornResult.value.map(clause => ({
          tex: katex.renderToString(hornClauseToTexImplication(clause), { throwOnError: false }),
          type: classifyHornClause(clause),
          clause,
        }));

        // Build graph and solve
        graphData = hornToGraph(hornResult.value);
        solverResult = solveHornSAT(hornResult.value);
        currentStep = 0;
        stopPlaying();
        applyStepToGraph();
      } else {
        clauseEntries = [];
        graphData = null;
        solverResult = null;
      }
    } else {
      hornResult = null;
      clauseEntries = [];
      graphData = null;
      solverResult = null;
      texHtml = '';
    }
  }

  function selectPreset(p: typeof presets[number]) {
    input = p.formula;
    activePreset = p.name;

    const tree = parser.parse(input);
    parseResult = parseProp(input, tree);

    if (parseResult.ok) {
      const tex = toTex(parseResult.value);
      texHtml = katex.renderToString(tex, {
        throwOnError: false,
        displayMode: true
      });

      hornResult = isHornFormula(parseResult.value);
      if (hornResult.ok) {
        clauseEntries = hornResult.value.map(clause => ({
          tex: katex.renderToString(hornClauseToTexImplication(clause), { throwOnError: false }),
          type: classifyHornClause(clause),
          clause,
        }));

        graphData = hornToGraph(hornResult.value);
        solverResult = solveHornSAT(hornResult.value);
        currentStep = 0;
        stopPlaying();
        applyStepToGraph();
      }
    }
  }

  function applyStepToGraph() {
    if (!graphData || !solverResult) return;

    const step = solverResult.steps[currentStep];
    if (!step) return;

    const satisfied = step.satisfiedSet;

    // Update node states
    for (const node of graphData.nodes) {
      if (node.kind === 'variable') {
        if (satisfied.has(node.id)) {
          node.state = 'satisfied';
        } else {
          node.state = 'neutral';
        }
      } else if (node.kind === 'junction') {
        const incoming = graphData.edges.filter(e => e.target === node.id);
        const allSatisfied = incoming.every(e => satisfied.has(e.source));
        node.state = allSatisfied ? 'satisfied' : 'neutral';
      } else if (node.kind === 'bottom') {
        node.state = step.goalReached ? 'active' : 'neutral';
      }
    }

    // Update edge states
    for (const edge of graphData.edges) {
      const sourceId = typeof edge.source === 'string' ? edge.source : (edge.source as any).id;
      if (satisfied.has(sourceId)) {
        edge.state = 'satisfied';
      } else {
        edge.state = 'neutral';
      }
    }

    // Force reactivity
    graphData = { ...graphData, nodes: [...graphData.nodes], edges: [...graphData.edges] };
  }

  function stepForward() {
    if (!solverResult || currentStep >= solverResult.steps.length - 1) return;
    currentStep++;
    applyStepToGraph();
  }

  function stepBack() {
    if (currentStep <= 0) return;
    currentStep--;
    applyStepToGraph();
  }

  function reset() {
    currentStep = 0;
    stopPlaying();
    applyStepToGraph();
  }

  function togglePlay() {
    if (isPlaying) {
      stopPlaying();
    } else {
      isPlaying = true;
      playInterval = setInterval(() => {
        if (!solverResult || currentStep >= solverResult.steps.length - 1) {
          stopPlaying();
          return;
        }
        stepForward();
      }, 1000);
    }
  }

  function stopPlaying() {
    isPlaying = false;
    if (playInterval) {
      clearInterval(playInterval);
      playInterval = null;
    }
  }

  // Initial parse
  selectPreset(presets[0]);
</script>

<svelte:head>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
</svelte:head>

<main>
  <!-- Top bar -->
  <header class="top-bar">
    <div class="editor-row">
      <a href="/" class="back-link">&larr; Back</a>
      <div class="editor-wrap">
        <CodeMirrorEditor
          bind:value={input}
          {language}
          oninput={handleInput}
        />
      </div>
    </div>

    <div class="presets-row">
      {#each presets as p}
        <button
          class="preset-chip"
          class:active={activePreset === p.name}
          onclick={() => selectPreset(p)}
          title={p.desc}
        >{p.name}</button>
      {/each}
    </div>

    {#if parseResult && !parseResult.ok}
      <div class="error-bar">Parse error: {parseResult.error}</div>
    {:else if hornResult && !hornResult.ok}
      <div class="error-bar">Not a Horn formula: {hornResult.error}</div>
    {/if}
  </header>

  <!-- Graph area -->
  <div class="graph-area">
    {#if graphData && solverResult}
      <Hypergraph data={graphData} />

      <div class="controls-bar">
        <button onclick={reset} title="Reset">Reset</button>
        <button onclick={stepBack} disabled={currentStep <= 0} title="Step Back">
          &larr; Back
        </button>
        <button onclick={togglePlay} title={isPlaying ? 'Pause' : 'Play'}>
          {isPlaying ? 'Pause' : 'Play'}
        </button>
        <button onclick={stepForward} disabled={!solverResult || currentStep >= solverResult.steps.length - 1} title="Step Forward">
          Fwd &rarr;
        </button>
        <span class="step-info">
          Step {currentStep + 1}/{solverResult.steps.length}
          {#if solverResult.steps[currentStep]}
            : {solverResult.steps[currentStep].description}
          {/if}
        </span>
      </div>
    {:else}
      <div class="empty-graph">
        <p>Enter a valid Horn formula to see the hypergraph</p>
      </div>
    {/if}
  </div>

  <!-- Right sidebar -->
  <aside class="sidebar">
    {#if texHtml}
      <div class="sidebar-section">
        <h3>Parsed Formula</h3>
        <div class="tex-display">
          {@html texHtml}
        </div>
      </div>
    {/if}

    {#if hornResult?.ok}
      <div class="sidebar-section">
        <h3>Clauses</h3>
        <div class="clause-list">
          {#each clauseEntries as entry, i}
            <div
              class="clause-item"
              class:fired={solverResult?.steps[currentStep]?.firedRules.includes(i)}
            >
              <span class="clause-tex">{@html entry.tex}</span>
              <span class="clause-type type-{entry.type}">{entry.type}</span>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    {#if solverResult}
      <div class="sidebar-section">
        <h3>Solver Result</h3>
        {#if solverResult.satisfiable}
          <div class="result-badge satisfiable">Satisfiable</div>
        {:else}
          <div class="result-badge unsatisfiable">Unsatisfiable</div>
        {/if}

        {#if solverResult.steps[currentStep]}
          <div class="step-detail">
            <strong>Step {currentStep + 1}/{solverResult.steps.length}</strong>
            <p>{solverResult.steps[currentStep].description}</p>
            {#if solverResult.steps[currentStep].goalReached}
              <div class="goal-reached">Goal contradiction reached!</div>
            {/if}
          </div>
        {/if}
      </div>
    {/if}
  </aside>
</main>

<style>
  :global(html), :global(body) {
    margin: 0;
    height: 100%;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    color: #222;
  }

  main {
    height: 100vh;
    display: grid;
    grid-template-rows: auto 1fr;
    grid-template-columns: 1fr 300px;
    background: #f5f5f5;
  }

  /* Top bar */
  .top-bar {
    grid-column: 1 / -1;
    background: #fff;
    border-bottom: 1px solid #ddd;
    padding: 0.5rem 1rem;
    z-index: 10;
  }

  .editor-row {
    display: flex;
    align-items: center;
    gap: 0.75rem;
  }

  .back-link {
    color: #667eea;
    text-decoration: none;
    font-weight: 500;
    white-space: nowrap;
  }

  .back-link:hover {
    text-decoration: underline;
  }

  .editor-wrap {
    flex: 1;
    min-width: 0;
  }

  .presets-row {
    display: flex;
    gap: 0.4rem;
    margin-top: 0.5rem;
    overflow-x: auto;
    padding-bottom: 0.25rem;
  }

  .preset-chip {
    padding: 0.2rem 0.6rem;
    border: 1px solid #ccc;
    border-radius: 12px;
    background: #f8f8f8;
    cursor: pointer;
    font-size: 0.78rem;
    white-space: nowrap;
    color: #555;
    transition: all 0.15s;
  }

  .preset-chip:hover {
    background: #eef;
    border-color: #99b;
  }

  .preset-chip.active {
    background: #667eea;
    color: #fff;
    border-color: #667eea;
  }

  .error-bar {
    margin-top: 0.4rem;
    padding: 0.3rem 0.6rem;
    background: #fff0f0;
    border: 1px solid #e88;
    border-radius: 4px;
    font-size: 0.85rem;
    color: #c33;
  }

  /* Graph area */
  .graph-area {
    display: flex;
    flex-direction: column;
    min-height: 0;
    position: relative;
    overflow: hidden;
  }

  .empty-graph {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #999;
    font-size: 0.95rem;
  }

  .controls-bar {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.5rem 0.75rem;
    background: #fff;
    border-top: 1px solid #ddd;
    flex-shrink: 0;
  }

  .controls-bar button {
    padding: 0.3rem 0.7rem;
    border: 1px solid #bbb;
    border-radius: 4px;
    background: #f8f8f8;
    cursor: pointer;
    font-size: 0.82rem;
    color: #333;
  }

  .controls-bar button:hover:not(:disabled) {
    background: #eee;
    border-color: #999;
  }

  .controls-bar button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .step-info {
    font-size: 0.8rem;
    color: #666;
    margin-left: 0.5rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    min-width: 0;
  }

  /* Sidebar */
  .sidebar {
    background: #fff;
    border-left: 1px solid #ddd;
    overflow-y: auto;
    padding: 1rem;
  }

  .sidebar-section {
    margin-bottom: 1.25rem;
  }

  .sidebar-section h3 {
    font-size: 0.85rem;
    color: #888;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin: 0 0 0.5rem 0;
  }

  .tex-display {
    font-size: 1rem;
    overflow-x: auto;
  }

  .clause-list {
    display: flex;
    flex-direction: column;
    gap: 0.35rem;
  }

  .clause-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.3rem 0.5rem;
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
    font-size: 0.9rem;
    overflow-x: auto;
    min-width: 0;
  }

  .clause-type {
    font-size: 0.7rem;
    padding: 0.1rem 0.4rem;
    border-radius: 8px;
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

  .type-empty {
    background: #fff3e0;
    color: #e65100;
  }

  .result-badge {
    display: inline-block;
    padding: 0.3rem 0.7rem;
    border-radius: 4px;
    font-weight: 600;
    font-size: 0.85rem;
  }

  .result-badge.satisfiable {
    background: #e8f5e9;
    color: #2e7d32;
  }

  .result-badge.unsatisfiable {
    background: #ffebee;
    color: #c62828;
  }

  .step-detail {
    margin-top: 0.75rem;
    font-size: 0.85rem;
    color: #444;
  }

  .step-detail p {
    margin: 0.25rem 0 0 0;
  }

  .goal-reached {
    margin-top: 0.5rem;
    color: #c62828;
    font-weight: 600;
    font-size: 0.85rem;
  }
</style>
