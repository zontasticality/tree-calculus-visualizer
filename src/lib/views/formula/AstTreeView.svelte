<script lang="ts">
  import type { Prop } from '$lib/ast/propositional';

  let { formula, compact = false }: { formula: Prop; compact?: boolean } = $props();

  interface TreeNode {
    label: string;
    children: TreeNode[];
  }

  function propToTree(prop: Prop): TreeNode {
    switch (prop.kind) {
      case 'var':
        return { label: prop.name, children: [] };
      case 'true':
        return { label: '⊤', children: [] };
      case 'false':
        return { label: '⊥', children: [] };
      case 'not':
        return { label: '¬', children: [propToTree(prop.inner)] };
      case 'and':
        return { label: '∧', children: [propToTree(prop.left), propToTree(prop.right)] };
      case 'or':
        return { label: '∨', children: [propToTree(prop.left), propToTree(prop.right)] };
      case 'implies':
        return { label: '→', children: [propToTree(prop.left), propToTree(prop.right)] };
      case 'iff':
        return { label: '↔', children: [propToTree(prop.left), propToTree(prop.right)] };
    }
  }

  const tree = $derived(propToTree(formula));
</script>

{#snippet renderNode(node: TreeNode, depth: number)}
  <div class="tree-node" style="--depth: {depth}">
    <span class="node-label">{node.label}</span>
    {#if node.children.length > 0}
      <div class="children">
        {#each node.children as child}
          {@render renderNode(child, depth + 1)}
        {/each}
      </div>
    {/if}
  </div>
{/snippet}

<div class="ast-tree-view" class:compact>
  {@render renderNode(tree, 0)}
</div>

<style>
  .ast-tree-view {
    padding: 0.5rem;
    font-family: 'Fira Code', monospace;
    font-size: 0.9rem;
    overflow: auto;
  }

  .ast-tree-view.compact {
    font-size: 0.75rem;
    padding: 0.25rem;
  }

  .tree-node {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding-left: calc(var(--depth) * 1rem);
  }

  .node-label {
    display: inline-block;
    padding: 0.1rem 0.4rem;
    background: #f0f0f0;
    border-radius: 4px;
    margin: 0.1rem 0;
    border: 1px solid #ddd;
  }

  .children {
    border-left: 1px solid #ccc;
    margin-left: 0.5rem;
    padding-left: 0.5rem;
  }
</style>
