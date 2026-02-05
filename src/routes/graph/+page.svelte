<script lang="ts">
  import { browser } from '$app/environment';
  import {
    SvelteFlow,
    Controls,
    Background,
    MiniMap,
    type Node,
    type Edge,
    type NodeTypes,
    type Connection,
    MarkerType,
  } from '@xyflow/svelte';
  import type { OnConnectStart, OnConnectEnd, OnConnect, FinalConnectionState } from '@xyflow/system';
  import '@xyflow/svelte/dist/style.css';
  import { PaneGroup, Pane, PaneResizer } from 'paneforge';

  import { parseProp, type ParseResult } from '$lib/parser/lezer-bridge';
  import { parser } from '$lib/parser/propositional.grammar';
  import CodeMirrorEditor from '$lib/components/CodeMirrorEditor.svelte';
  import { propLanguageSupport } from '$lib/parser/prop-language';
  import { presets } from '$lib/nodes/presets';
  import { createFormulaNode, createCNFNodeFromFormula } from '$lib/nodes/factory';
  import type { NodeData, ViewType, CNFNodeData } from '$lib/nodes/types';
  import { getAvailableTransforms, executeTransform } from '$lib/transforms/registry';
  import type { TransformDefinition } from '$lib/transforms/types';
  import CustomNode from '$lib/components/flow/CustomNode.svelte';
  import TraceScrubber from '$lib/components/TraceScrubber.svelte';
  import ExpandedModal from '$lib/components/ExpandedModal.svelte';
  import { goToStep, type AlgorithmTrace } from '$lib/transforms/trace';

  const language = propLanguageSupport();

  // Flow state
  let nodes = $state<Node<NodeData>[]>([]);
  let edges = $state<Edge[]>([]);
  let selectedNodeId = $state<string | null>(null);
  let expandedNodeId = $state<string | null>(null);

  // Input state
  let input = $state('(P) & (!P | Q) & (!Q | R)');
  let activePreset = $state<string | null>('Simple Chain');
  let parseError = $state<string | null>(null);

  // Transform menu state
  let showTransformMenu = $state(false);
  let transformMenuPos = $state({ x: 0, y: 0 });
  let transformSourceNodeId = $state<string | null>(null);
  let availableTransforms = $state<TransformDefinition[]>([]);
  let connectionMade = $state(false); // Track if connection was successful

  // Node type mapping for SvelteFlow
  const nodeTypes: NodeTypes = {
    custom: CustomNode as any,
  };

  // Derived state
  const selectedNode = $derived(nodes.find(n => n.id === selectedNodeId));
  const expandedNode = $derived(nodes.find(n => n.id === expandedNodeId));

  // Callbacks to pass through node data
  function handleViewChange(nodeId: string, view: ViewType) {
    nodes = nodes.map(n => {
      if (n.id === nodeId) {
        return {
          ...n,
          data: { ...n.data, activeView: view } as NodeData,
        };
      }
      return n;
    });
  }

  function handleExpand(nodeId: string) {
    expandedNodeId = nodeId;
  }

  function handleTraceStep(nodeId: string, stepIndex: number) {
    nodes = nodes.map(n => {
      if (n.id === nodeId && n.data.kind === 'cnf' && n.data.trace) {
        return {
          ...n,
          data: {
            ...n.data,
            trace: goToStep(n.data.trace, stepIndex),
          } as CNFNodeData,
        };
      }
      return n;
    });
  }

  // Inject callbacks into node data
  function injectCallbacks(data: NodeData): NodeData {
    return {
      ...data,
      onViewChange: handleViewChange,
      onExpand: handleExpand,
      ...(data.kind === 'cnf' ? { onTraceStep: handleTraceStep } : {}),
    } as NodeData;
  }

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

    // Create formula node
    const formulaData = createFormulaNode(result.value, input, activePreset ?? 'Formula');

    // Position new node
    const x = 100 + nodes.length * 50;
    const y = 100 + nodes.length * 30;

    const newNode: Node<NodeData> = {
      id: formulaData.id,
      type: 'custom',
      position: { x, y },
      data: injectCallbacks(formulaData),
    };

    nodes = [...nodes, newNode];
    selectedNodeId = newNode.id;
  }

  const handleConnect: OnConnect = (connection) => {
    if (!connection.source || !connection.target) return;

    connectionMade = true; // Mark that a connection was made

    const newEdge: Edge = {
      id: `e-${connection.source}-${connection.target}`,
      source: connection.source,
      target: connection.target,
      markerEnd: { type: MarkerType.ArrowClosed },
    };

    edges = [...edges, newEdge];
  };

  // Double-click detection for node expansion
  let lastClickTime = 0;
  let lastClickNodeId = '';

  function handleNodeClick({ node }: { node: Node; event: MouseEvent | TouchEvent }) {
    const now = Date.now();
    if (node.id === lastClickNodeId && now - lastClickTime < 300) {
      // Double click detected
      expandedNodeId = node.id;
      lastClickTime = 0;
      lastClickNodeId = '';
    } else {
      // Single click
      selectedNodeId = node.id;
      lastClickTime = now;
      lastClickNodeId = node.id;
    }
  }

  function handlePaneClick() {
    selectedNodeId = null;
    showTransformMenu = false;
  }

  const handleConnectStart: OnConnectStart = (event, params) => {
    connectionMade = false; // Reset flag
    if (params.handleType === 'source' && params.nodeId) {
      transformSourceNodeId = params.nodeId;
    }
  };

  const handleConnectEnd: OnConnectEnd = (event, connectionState) => {
    // Only show transform menu if connection was NOT made to another node
    if (connectionMade) {
      transformSourceNodeId = null;
      connectionMade = false;
      return;
    }

    if (!transformSourceNodeId) return;

    const sourceNode = nodes.find(n => n.id === transformSourceNodeId);
    if (!sourceNode) {
      transformSourceNodeId = null;
      return;
    }

    // Get available transforms for this node
    const transforms = getAvailableTransforms(sourceNode.data);
    if (transforms.length === 0) {
      transformSourceNodeId = null;
      return;
    }

    // Show transform menu at drop position
    const clientX = 'clientX' in event ? event.clientX : event.changedTouches[0].clientX;
    const clientY = 'clientY' in event ? event.clientY : event.changedTouches[0].clientY;

    availableTransforms = transforms;
    transformMenuPos = { x: clientX, y: clientY };
    showTransformMenu = true;
  };

  function applyTransform(transform: TransformDefinition) {
    if (!transformSourceNodeId) return;

    const sourceNode = nodes.find(n => n.id === transformSourceNodeId);
    if (!sourceNode) return;

    const result = executeTransform(transform.type, sourceNode.data);
    if (!result) return;

    // Position new node to the right of source
    const x = sourceNode.position.x + 350;
    const y = sourceNode.position.y;

    const newNode: Node<NodeData> = {
      id: result.outputData.id,
      type: 'custom',
      position: { x, y },
      data: injectCallbacks(result.outputData),
    };

    // Create edge from source to new node
    const newEdge: Edge = {
      id: `e-${sourceNode.id}-${newNode.id}`,
      source: sourceNode.id,
      target: newNode.id,
      label: transform.label,
      markerEnd: { type: MarkerType.ArrowClosed },
    };

    nodes = [...nodes, newNode];
    edges = [...edges, newEdge];
    selectedNodeId = newNode.id;
    showTransformMenu = false;
    transformSourceNodeId = null;
  }

  function closeTransformMenu() {
    showTransformMenu = false;
    transformSourceNodeId = null;
  }

  function closeModal() {
    expandedNodeId = null;
  }

  function deleteSelectedNode() {
    if (!selectedNodeId) return;
    nodes = nodes.filter(n => n.id !== selectedNodeId);
    edges = edges.filter(e => e.source !== selectedNodeId && e.target !== selectedNodeId);
    selectedNodeId = null;
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === 'Delete' || e.key === 'Backspace') {
      if (selectedNodeId && document.activeElement?.tagName !== 'INPUT') {
        deleteSelectedNode();
      }
    }
    if (e.key === 'Escape') {
      closeTransformMenu();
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
          <SvelteFlow
            {nodes}
            {edges}
            {nodeTypes}
            fitView
            onconnect={handleConnect}
            onnodeclick={handleNodeClick}
            onpaneclick={handlePaneClick}
            onconnectstart={handleConnectStart}
            onconnectend={handleConnectEnd}
          >
            <Controls />
            <Background />
            <MiniMap />
          </SvelteFlow>

          {#if showTransformMenu}
            <div
              class="transform-menu"
              style="left: {transformMenuPos.x}px; top: {transformMenuPos.y}px;"
            >
              <div class="menu-header">Transform</div>
              {#each availableTransforms as transform}
                <button class="menu-item" onclick={() => applyTransform(transform)}>
                  {transform.label}
                  <span class="menu-desc">{transform.description}</span>
                </button>
              {/each}
              <button class="menu-item cancel" onclick={closeTransformMenu}>Cancel</button>
            </div>
          {/if}
        </div>
      </Pane>

      <PaneResizer class="resizer" />

      <!-- Properties Panel -->
      <Pane defaultSize={25} minSize={15} collapsible>
        <div class="properties">
          {#if selectedNode}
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
                <button class="action-btn" onclick={() => expandedNodeId = selectedNode.id}>Expand</button>
              </div>
            </div>
          {:else}
            <div class="no-selection">
              <p>Select a node to view properties</p>
              <div class="help">
                <p><strong>Shortcuts:</strong></p>
                <ul>
                  <li>Drag from handle → Transform</li>
                  <li>Double-click → Expand</li>
                  <li>Delete/Backspace → Remove</li>
                </ul>
              </div>
            </div>
          {/if}
        </div>
      </Pane>
    </PaneGroup>

    {#if expandedNode}
      <ExpandedModal
        data={expandedNode.data}
        onClose={closeModal}
        onViewChange={(v) => handleViewChange(expandedNode.id, v)}
        onTraceStep={(i) => handleTraceStep(expandedNode.id, i)}
      />
    {/if}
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

  .transform-menu {
    position: fixed;
    z-index: 100;
    background: #fff;
    border: 1px solid #ccc;
    border-radius: 8px;
    box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
    min-width: 180px;
    overflow: hidden;
  }

  .menu-header {
    padding: 0.5rem 0.75rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: #888;
    text-transform: uppercase;
    border-bottom: 1px solid #eee;
  }

  .menu-item {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    width: 100%;
    padding: 0.5rem 0.75rem;
    border: none;
    background: transparent;
    cursor: pointer;
    text-align: left;
    font-size: 0.9rem;
    color: #333;
    transition: background 0.1s;
  }

  .menu-item:hover {
    background: #f5f5f5;
  }

  .menu-item.cancel {
    border-top: 1px solid #eee;
    color: #888;
  }

  .menu-desc {
    font-size: 0.75rem;
    color: #888;
    margin-top: 0.15rem;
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
