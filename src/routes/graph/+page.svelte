<script lang="ts">
  import { browser } from '$app/environment';
  import { SvelteFlowProvider, type Node, type Edge } from '@xyflow/svelte';
  import '@xyflow/svelte/dist/style.css';
  import { PaneGroup, Pane, PaneResizer } from 'paneforge';

  import { parseProp } from '$lib/parser/lezer-bridge';
  import { parser } from '$lib/parser/propositional.grammar';
  import CodeMirrorEditor from '$lib/components/CodeMirrorEditor.svelte';
  import { propLanguageSupport } from '$lib/parser/prop-language';
  import { presets } from '$lib/nodes/presets';
  import { createFormulaNode } from '$lib/nodes/factory';
  import type { NodeData, ViewType, TransformEdgeData } from '$lib/nodes/types';
  import FlowCanvas from '$lib/components/flow/FlowCanvas.svelte';
  import EdgeFocusOverlay from '$lib/components/flow/EdgeFocusOverlay.svelte';
  import { setNodeCallbacks } from '$lib/components/flow/context';
  import TraceScrubber from '$lib/components/TraceScrubber.svelte';
  import { goToStep, type AlgorithmTrace } from '$lib/transforms/trace';

  const language = propLanguageSupport();

  // Flow state
  let nodes = $state<Node[]>([]);
  let edges = $state<Edge[]>([]);
  let selectedNodeId = $state<string | null>(null);
  let selectedEdgeId = $state<string | null>(null);
  let focusedNodeId = $state<string | null>(null);
  let focusedEdgeId = $state<string | null>(null);

  // Input state
  let input = $state('(P) & (!P | Q) & (!Q | R)');
  let activePreset = $state<string | null>('Simple Chain');
  let parseError = $state<string | null>(null);

  // Derived state - only select custom nodes
  const selectedNode = $derived(
    nodes.find(n => n.id === selectedNodeId && n.type === 'custom') as Node<NodeData> | undefined
  );

  // Derived state - selected edge
  const selectedEdge = $derived(
    edges.find(e => e.id === selectedEdgeId && e.type === 'transform') as Edge | undefined
  );
  const selectedEdgeData = $derived(
    selectedEdge?.data as TransformEdgeData | undefined
  );

  // Callbacks for node data updates
  function handleViewChange(nodeId: string, view: ViewType) {
    nodes = nodes.map(n => {
      if (n.id === nodeId && n.type === 'custom') {
        return {
          ...n,
          data: { ...(n.data as NodeData), activeView: view },
        };
      }
      return n;
    });
  }

  function handleTraceStep(nodeId: string, stepIndex: number) {
    // Update node trace
    nodes = nodes.map(n => {
      if (n.type !== 'custom') return n;
      const data = n.data as NodeData;
      if (n.id === nodeId && (data.kind === 'cnf' || data.kind === 'combinator') && data.trace) {
        return {
          ...n,
          data: {
            ...data,
            trace: goToStep(data.trace as AlgorithmTrace<unknown>, stepIndex),
          },
        };
      }
      return n;
    });

    // Also sync to the incoming edge if it has a trace
    const incomingEdge = edges.find(e => e.target === nodeId && e.type === 'transform');
    if (incomingEdge?.data?.trace) {
      handleEdgeTraceStep(incomingEdge.id, stepIndex);
    }
  }

  function handleEdgeTraceStep(edgeId: string, stepIndex: number) {
    edges = edges.map(e => {
      if (e.id !== edgeId || e.type !== 'transform') return e;
      const data = e.data as TransformEdgeData;
      if (!data.trace) return e;
      const updatedTrace = goToStep(data.trace, stepIndex);
      return { ...e, data: { ...data, trace: updatedTrace } };
    });

    // Sync to target node's trace
    const edge = edges.find(e => e.id === edgeId);
    if (edge) {
      nodes = nodes.map(n => {
        if (n.id !== edge.target || n.type !== 'custom') return n;
        const data = n.data as NodeData;
        if ((data.kind === 'cnf' || data.kind === 'combinator') && data.trace) {
          return {
            ...n,
            data: {
              ...data,
              trace: goToStep(data.trace as AlgorithmTrace<unknown>, stepIndex),
            },
          };
        }
        return n;
      });
    }
  }

  function handleEdgeSelect(edgeId: string | null) {
    selectedEdgeId = edgeId;
    if (edgeId) {
      selectedNodeId = null;
    }
  }

  // Edge focus (full-screen overlay)
  const focusedEdge = $derived(
    edges.find(e => e.id === focusedEdgeId && e.type === 'transform') as Edge | undefined
  );
  const focusedEdgeData = $derived(focusedEdge?.data as TransformEdgeData | undefined);
  const focusedEdgeTargetNode = $derived(
    focusedEdge ? nodes.find(n => n.id === focusedEdge.target && n.type === 'custom') as Node<NodeData> | undefined : undefined
  );

  function handleEdgeExpand(edgeId: string) {
    if (focusedEdgeId === edgeId) {
      focusedEdgeId = null;
    } else {
      focusedEdgeId = edgeId;
    }
  }

  // Provide callbacks via Svelte context (accessible by CustomNode and TransformEdge)
  setNodeCallbacks({
    onViewChange: handleViewChange,
    onExpand: handleNodeExpand,
    onTraceStep: handleTraceStep,
    onEdgeTraceStep: handleEdgeTraceStep,
    onEdgeSelect: handleEdgeSelect,
    onEdgeExpand: handleEdgeExpand,
  });

  function handleInput(value: string) {
    input = value;
    activePreset = null;
    parseError = null;
  }

  function selectPreset(preset: typeof presets[number]) {
    input = preset.formula;
    activePreset = preset.name;
    parseError = null;
  }

  function createNodeFromInput() {
    const tree = parser.parse(input);
    const result = parseProp(input, tree);

    if (!result.ok) {
      parseError = result.error;
      return;
    }

    parseError = null;

    const formulaData = createFormulaNode(result.value, input, activePreset ?? 'Formula');
    const x = 100 + nodes.filter(n => n.type === 'custom').length * 50;
    const y = 100 + nodes.filter(n => n.type === 'custom').length * 30;

    const newNode: Node<NodeData> = {
      id: formulaData.id,
      type: 'custom',
      position: { x, y },
      data: formulaData,
    };

    nodes = [...nodes, newNode];
    selectedNodeId = newNode.id;
  }

  function handleNodeSelect(nodeId: string | null) {
    selectedNodeId = nodeId;
    if (nodeId) {
      selectedEdgeId = null;
    }
  }

  function handleNodeExpand(nodeId: string) {
    if (focusedNodeId === nodeId) {
      // Unfocus: clear focused flag on the node
      nodes = nodes.map(n => {
        if (n.id === nodeId && n.type === 'custom') {
          return {
            ...n,
            data: { ...(n.data as NodeData), focused: false },
          };
        }
        return n;
      });
      focusedNodeId = null;
    } else {
      // Focus: clear any previous focused node, set new one
      nodes = nodes.map(n => {
        if (n.type !== 'custom') return n;
        const data = n.data as NodeData;
        if (n.id === nodeId) {
          return {
            ...n,
            data: { ...data, focused: true },
          };
        }
        if (data.focused) {
          return {
            ...n,
            data: { ...data, focused: false },
          };
        }
        return n;
      });
      focusedNodeId = nodeId;
    }
  }

  function deleteSelectedNode() {
    if (!selectedNodeId) return;
    const deletingId = selectedNodeId;
    if (focusedNodeId === deletingId) {
      focusedNodeId = null;
    }
    nodes = nodes.filter(n => n.id !== deletingId);
    edges = edges.filter(e => e.source !== deletingId && e.target !== deletingId);
    selectedNodeId = null;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedNodeId && document.activeElement?.tagName !== 'INPUT') {
        deleteSelectedNode();
      }
    }
    if (e.key === 'Escape') {
      if (focusedEdgeId) {
        focusedEdgeId = null;
        return;
      }
      // Remove any picker nodes
      nodes = nodes.filter(n => n.type !== 'picker');
      selectedEdgeId = null;
      if (focusedNodeId) {
        handleNodeExpand(focusedNodeId);
      }
    }
  }
</script>

<svelte:head>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.9/dist/katex.min.css">
</svelte:head>

<svelte:window onkeydown={handleKeydown} />

{#if browser}
  <div class="page">
    <!-- Top Toolbar -->
    <header class="toolbar">
      <a href="/" class="back-link">← Back</a>

      <div class="input-section">
        <CodeMirrorEditor
          bind:value={input}
          {language}
          oninput={handleInput}
        />
        <button class="add-btn" onclick={createNodeFromInput} title="Add to canvas">+</button>
      </div>

      <div class="presets-section">
        {#each presets as preset}
          <button
            class="preset-chip"
            class:active={activePreset === preset.name}
            onclick={() => selectPreset(preset)}
            title={preset.description}
          >{preset.name}</button>
        {/each}
      </div>

      {#if parseError}
        <div class="error">{parseError}</div>
      {/if}
    </header>

    <!-- Main Content -->
    <PaneGroup direction="horizontal" class="main-content">
      <!-- Canvas -->
      <Pane defaultSize={75} minSize={50}>
        <div class="canvas-wrapper">
          <SvelteFlowProvider>
            <FlowCanvas
              bind:nodes
              bind:edges
              {focusedNodeId}
              onNodeSelect={handleNodeSelect}
              onNodeExpand={handleNodeExpand}
              onEdgeSelect={handleEdgeSelect}
            />
          </SvelteFlowProvider>
          {#if focusedEdgeData && focusedEdgeTargetNode && focusedEdge}
            <EdgeFocusOverlay
              edgeData={focusedEdgeData}
              targetData={focusedEdgeTargetNode.data as NodeData}
              onClose={() => focusedEdgeId = null}
              onTraceStep={(i) => handleEdgeTraceStep(focusedEdge.id, i)}
            />
          {/if}
        </div>
      </Pane>

      <PaneResizer class="resizer" />

      <!-- Properties Panel -->
      <Pane defaultSize={25} minSize={15} collapsible>
        <div class="properties">
          {#if selectedEdge && selectedEdgeData}
            <div class="prop-section">
              <h3>Transform: {selectedEdgeData.transformLabel}</h3>
              <p class="prop-kind">Mode: {selectedEdgeData.mode}</p>

              {#if selectedEdgeData.result}
                <p class="prop-result" class:sat={selectedEdgeData.result === 'SAT'} class:unsat={selectedEdgeData.result === 'UNSAT'}>
                  Result: {selectedEdgeData.result}
                </p>
              {/if}

              {#if selectedEdgeData.trace && selectedEdgeData.trace.steps.length > 0}
                <div class="trace-section">
                  <h4>Trace</h4>
                  <TraceScrubber
                    trace={selectedEdgeData.trace}
                    onStep={(i) => handleEdgeTraceStep(selectedEdge.id, i)}
                  />
                </div>
              {/if}
            </div>
          {:else if selectedNode}
            <div class="prop-section">
              <h3>Selected: {selectedNode.data.label}</h3>
              <p class="prop-kind">Kind: {selectedNode.data.kind}</p>

              {#if selectedNode.data.kind === 'cnf' && selectedNode.data.trace}
                <div class="trace-section">
                  <h4>Trace</h4>
                  <TraceScrubber
                    trace={selectedNode.data.trace}
                    onStep={(i) => handleTraceStep(selectedNode.id, i)}
                  />
                </div>
              {/if}

              <div class="actions">
                <button class="action-btn" onclick={deleteSelectedNode}>Delete Node</button>
                <button class="action-btn" onclick={() => handleNodeExpand(selectedNode.id)}>
                  {focusedNodeId === selectedNode.id ? 'Collapse' : 'Expand'}
                </button>
              </div>
            </div>
          {:else}
            <div class="no-selection">
              <p>Select a node or edge to view properties</p>
              <div class="help">
                <p><strong>Shortcuts:</strong></p>
                <ul>
                  <li>Drag from handle → Transform</li>
                  <li>Double-click → Expand</li>
                  <li>Click edge → Trace controls</li>
                  <li>Double-click edge → Focus view</li>
                  <li>Delete/Backspace → Remove</li>
                  <li>ESC → Collapse / Cancel</li>
                </ul>
              </div>
            </div>
          {/if}
        </div>
      </Pane>
    </PaneGroup>
  </div>
{/if}

<style>
  :global(html), :global(body) {
    margin: 0;
    height: 100%;
    overflow: hidden;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
    color: #222;
  }

  .page {
    height: 100vh;
    display: flex;
    flex-direction: column;
  }

  /* Toolbar */
  .toolbar {
    display: flex;
    align-items: center;
    gap: 1rem;
    padding: 0.5rem 1rem;
    background: #fff;
    border-bottom: 1px solid #ddd;
    flex-wrap: wrap;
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

  .input-section {
    display: flex;
    gap: 0.5rem;
    align-items: stretch;
    flex: 1;
    min-width: 200px;
    max-width: 500px;
  }

  .input-section :global(.cm-wrapper) {
    flex: 1;
  }

  .add-btn {
    width: 36px;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #f8f8f8;
    cursor: pointer;
    font-size: 1.2rem;
    color: #667eea;
    transition: all 0.15s;
  }

  .add-btn:hover {
    background: #667eea;
    color: #fff;
    border-color: #667eea;
  }

  .presets-section {
    display: flex;
    gap: 0.3rem;
    flex-wrap: wrap;
  }

  .preset-chip {
    padding: 0.2rem 0.5rem;
    border: 1px solid #ccc;
    border-radius: 10px;
    background: #f8f8f8;
    cursor: pointer;
    font-size: 0.72rem;
    color: #555;
    transition: all 0.15s;
    white-space: nowrap;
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

  .error {
    padding: 0.3rem 0.6rem;
    background: #fff0f0;
    border: 1px solid #e88;
    border-radius: 4px;
    font-size: 0.8rem;
    color: #c33;
  }

  /* Main content */
  :global(.main-content) {
    flex: 1;
    min-height: 0;
  }

  :global(.resizer) {
    width: 4px;
    background: #ddd;
    cursor: col-resize;
    transition: background 0.15s;
  }

  :global(.resizer:hover),
  :global(.resizer[data-state="dragging"]) {
    background: #667eea;
  }

  .canvas-wrapper {
    height: 100%;
    position: relative;
    background: #f5f5f5;
  }

  /* Properties panel */
  .properties {
    height: 100%;
    overflow-y: auto;
    padding: 1rem;
    background: #fff;
    border-left: 1px solid #ddd;
  }

  .prop-section {
    margin-bottom: 1.5rem;
  }

  h3 {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #888;
    margin: 0 0 0.5rem 0;
  }

  h4 {
    font-size: 0.75rem;
    color: #666;
    margin: 0.75rem 0 0.5rem 0;
  }

  .prop-kind {
    font-size: 0.85rem;
    color: #666;
    margin: 0.25rem 0;
  }

  .prop-result {
    font-size: 0.85rem;
    font-weight: 600;
    margin: 0.25rem 0;
    padding: 0.2rem 0.5rem;
    border-radius: 4px;
    display: inline-block;
  }

  .prop-result.sat {
    background: #e6f9e6;
    color: #2a7e2a;
  }

  .prop-result.unsat {
    background: #fde8e8;
    color: #c33;
  }

  .trace-section {
    margin-top: 1rem;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  .action-btn {
    padding: 0.5rem 0.75rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #f8f8f8;
    cursor: pointer;
    font-size: 0.85rem;
    color: #333;
    transition: all 0.15s;
  }

  .action-btn:hover {
    background: #eee;
    border-color: #999;
  }

  .no-selection {
    color: #999;
    font-size: 0.9rem;
  }

  .no-selection p {
    margin: 0 0 1rem 0;
  }

  .help {
    margin-top: 1.5rem;
    padding-top: 1rem;
    border-top: 1px solid #eee;
  }

  .help p {
    margin: 0 0 0.5rem 0;
    font-size: 0.8rem;
  }

  .help ul {
    margin: 0;
    padding-left: 1.2rem;
    font-size: 0.75rem;
    line-height: 1.6;
  }
</style>
