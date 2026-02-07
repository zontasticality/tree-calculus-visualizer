<script lang="ts">
  import { tick, untrack } from 'svelte';
  import {
    SvelteFlow,
    Controls,
    Background,
    MiniMap,
    Panel,
    useSvelteFlow,
    type Node,
    type Edge,
    type NodeTypes,
    type EdgeTypes,
    type OnConnectEnd,
    MarkerType,
  } from '@xyflow/svelte';

  import type { NodeData, TransformEdgeData } from '$lib/nodes/types';
  import type { TransformDefinition } from '$lib/transforms/types';
  import { getAvailableTransforms, executeTransform } from '$lib/transforms/registry';
  import CustomNode from './CustomNode.svelte';
  import TransformPickerNode from './TransformPickerNode.svelte';
  import TransformEdge from './TransformEdge.svelte';

  // Props from parent
  let {
    nodes = $bindable<Node[]>([]),
    edges = $bindable<Edge[]>([]),
    focusedNodeId = null as string | null,
    onNodeSelect,
    onNodeExpand,
    onEdgeSelect,
  }: {
    nodes: Node[];
    edges: Edge[];
    focusedNodeId?: string | null;
    onNodeSelect?: (nodeId: string | null) => void;
    onNodeExpand?: (nodeId: string) => void;
    onEdgeSelect?: (edgeId: string | null) => void;
  } = $props();

  // Picker node data type
  type PickerNodeData = {
    sourceNodeId: string;
    transforms: TransformDefinition[];
    onSelect: (pickerId: string, transform: TransformDefinition) => void;
    onCancel: (pickerId: string) => void;
  };

  const nodeTypes: NodeTypes = {
    custom: CustomNode as any,
    picker: TransformPickerNode as any,
  };

  const edgeTypes: EdgeTypes = {
    transform: TransformEdge as any,
  };

  // Get SvelteFlow utilities
  const { screenToFlowPosition, fitView } = useSvelteFlow();

  // Set of picker node IDs that should not be dismissed on next pane click
  let recentPickerIds = new Set<string>();

  // Double-click detection (SvelteFlow doesn't expose a node dblclick event)
  let lastClickTime = 0;
  let lastClickNodeId = '';

  function handleNodeClick({ node }: { node: Node; event: MouseEvent | TouchEvent }) {
    if (node.type !== 'custom') return;

    onEdgeSelect?.(null);

    const now = Date.now();
    if (node.id === lastClickNodeId && now - lastClickTime < 300) {
      // Double click - expand
      onNodeExpand?.(node.id);
      lastClickTime = 0;
      lastClickNodeId = '';
    } else {
      // Single click - select
      onNodeSelect?.(node.id);
      lastClickTime = now;
      lastClickNodeId = node.id;
    }
  }

  function handlePaneClick() {
    // If focused, unfocus instead of normal pane click behavior
    if (focusedNodeId) {
      onNodeExpand?.(focusedNodeId);
      return;
    }

    onNodeSelect?.(null);
    onEdgeSelect?.(null);
    // Remove any picker nodes and their edges (except recently created ones)
    const pickerNodes = nodes.filter(n => n.type === 'picker' && !recentPickerIds.has(n.id));
    recentPickerIds.clear();
    if (pickerNodes.length > 0) {
      const pickerIds = new Set(pickerNodes.map(n => n.id));
      nodes = nodes.filter(n => !pickerIds.has(n.id));
      edges = edges.filter(e => !pickerIds.has(e.target));
    }
  }

  // Track previous focused ID so we can detect actual transitions
  let prevFocusedId: string | null = null;

  // Watch focusedNodeId to zoom in/out
  $effect(() => {
    const nodeId = focusedNodeId;

    // Skip if nothing changed
    if (nodeId === prevFocusedId) return;
    const wasFocused = prevFocusedId;
    prevFocusedId = nodeId;

    if (nodeId) {
      // Focus: set explicit size on the node, then fitView to it
      nodes = untrack(() => nodes.map(n => {
        if (n.id === nodeId) {
          return { ...n, width: 800, height: 600 };
        }
        return n;
      }));
      tick().then(() => {
        fitView({ nodes: [{ id: nodeId }], padding: 0.05, duration: 400 });
      });
    } else if (wasFocused) {
      // Unfocus: remove explicit width/height, then fit all
      nodes = untrack(() => nodes.map(n => {
        const { width, height, ...rest } = n;
        return rest;
      }));
      tick().then(() => {
        fitView({ duration: 400, padding: 0.1 });
      });
    }
  });

  const handleConnectEnd: OnConnectEnd = (event, connectionState) => {
    // Only create picker when dropped on empty space (not a valid connection)
    if (connectionState.isValid) return;

    const fromNodeId = connectionState.fromNode?.id;
    if (!fromNodeId) return;

    const sourceNode = nodes.find(n => n.id === fromNodeId);
    if (!sourceNode || sourceNode.type !== 'custom') return;

    const transforms = getAvailableTransforms(sourceNode.data as NodeData);
    if (transforms.length === 0) return;

    // Get drop position
    const { clientX, clientY } =
      'changedTouches' in event ? event.changedTouches[0] : event;

    const position = screenToFlowPosition({ x: clientX, y: clientY });

    // Create picker node at drop position
    const pickerId = `picker-${Date.now()}`;

    const pickerNode: Node<PickerNodeData> = {
      id: pickerId,
      type: 'picker',
      position,
      origin: [0.5, 0.5] as [number, number],
      data: {
        sourceNodeId: fromNodeId,
        transforms,
        onSelect: handlePickerSelect,
        onCancel: handlePickerCancel,
      },
    };

    // Create temporary edge to picker
    const pickerEdgeId = `e-${fromNodeId}-${pickerId}`;
    const pickerEdge: Edge = {
      id: pickerEdgeId,
      source: fromNodeId,
      target: pickerId,
      style: 'stroke-dasharray: 5 5;',
      animated: true,
    };

    nodes = [...nodes, pickerNode];
    edges = [...edges, pickerEdge];
    // Guard this picker from being dismissed by the pane click that follows connectend
    recentPickerIds.add(pickerId);
  };

  function handlePickerSelect(pickerId: string, transform: TransformDefinition) {
    const pickerNode = nodes.find(n => n.id === pickerId);
    if (!pickerNode || pickerNode.type !== 'picker') return;

    const pickerData = pickerNode.data as PickerNodeData;
    const sourceNode = nodes.find(n => n.id === pickerData.sourceNodeId);
    if (!sourceNode) {
      nodes = nodes.filter(n => n.id !== pickerId);
      edges = edges.filter(e => e.target !== pickerId);
      return;
    }

    const result = executeTransform(transform.type, sourceNode.data as NodeData);
    if (!result) {
      nodes = nodes.filter(n => n.id !== pickerId);
      edges = edges.filter(e => e.target !== pickerId);
      return;
    }

    // Create result node at picker position
    const newNode: Node<NodeData> = {
      id: result.outputData.id,
      type: 'custom',
      position: pickerNode.position,
      data: result.outputData,
    };

    // Determine SAT/UNSAT result badge from output label
    const outputLabel = result.outputData.label;
    let resultBadge: 'SAT' | 'UNSAT' | null = null;
    if (outputLabel === 'SAT') resultBadge = 'SAT';
    else if (outputLabel === 'UNSAT') resultBadge = 'UNSAT';

    // Create final edge with transform data
    const edgeData: TransformEdgeData = {
      transformType: transform.type,
      transformLabel: transform.label,
      mode: transform.mode,
      result: resultBadge,
      trace: result.trace,
    };

    const newEdge: Edge = {
      id: `e-${sourceNode.id}-${newNode.id}`,
      source: sourceNode.id,
      target: newNode.id,
      type: 'transform',
      data: edgeData,
      markerEnd: { type: MarkerType.ArrowClosed },
    };

    // Remove picker node and its edge, add result node and edge
    nodes = nodes.filter(n => n.id !== pickerId);
    edges = edges.filter(e => e.target !== pickerId);
    nodes = [...nodes, newNode];
    edges = [...edges, newEdge];
    onNodeSelect?.(newNode.id);
  }

  function handlePickerCancel(pickerId: string) {
    nodes = nodes.filter(n => n.id !== pickerId);
    edges = edges.filter(e => e.target !== pickerId);
  }
</script>

<SvelteFlow
  bind:nodes
  bind:edges
  {nodeTypes}
  {edgeTypes}
  fitView
  zoomOnDoubleClick={false}
  onnodeclick={handleNodeClick}
  onpaneclick={handlePaneClick}
  onconnectend={handleConnectEnd}
>
  <Controls />
  <Background />
  <MiniMap />
  {#if focusedNodeId}
    <Panel position="top-left">
      <button class="back-btn" onclick={() => onNodeExpand?.(focusedNodeId!)}>
        ← Back to overview
      </button>
    </Panel>
  {/if}
</SvelteFlow>

<style>
  .back-btn {
    padding: 0.4rem 0.8rem;
    border: 1px solid #ccc;
    border-radius: 6px;
    background: #fff;
    cursor: pointer;
    font-size: 0.85rem;
    color: #333;
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.1);
    transition: all 0.15s;
  }

  .back-btn:hover {
    background: #f0f0f0;
    border-color: #999;
  }
</style>
