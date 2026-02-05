<script lang="ts">
  import type { Prop } from '$lib/ast/propositional';
  import { toTex } from '$lib/ast/propositional';
  import katex from 'katex';

  let { formula, compact = false }: { formula: Prop; compact?: boolean } = $props();

  const html = $derived.by(() => {
    const tex = toTex(formula);
    return katex.renderToString(tex, {
      throwOnError: false,
      displayMode: !compact,
    });
  });
</script>

<div class="latex-view" class:compact>
  {@html html}
</div>

<style>
  .latex-view {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.5rem;
    overflow: auto;
    min-height: 40px;
  }

  .latex-view.compact {
    font-size: 0.85rem;
  }

  .latex-view :global(.katex) {
    white-space: nowrap;
  }
</style>
