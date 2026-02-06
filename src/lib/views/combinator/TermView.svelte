<script lang="ts">
  import type { CombTerm } from '$lib/ast/combinator';
  import { combToTex } from '$lib/ast/combinator';
  import katex from 'katex';

  let { term, compact = false }: { term: CombTerm; compact?: boolean } = $props();

  const html = $derived.by(() => {
    const tex = combToTex(term);
    return katex.renderToString(tex, {
      throwOnError: false,
      displayMode: !compact,
    });
  });
</script>

<div class="term-view" class:compact>
  {@html html}
</div>

<style>
  .term-view {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.5rem;
    overflow: auto;
    min-height: 40px;
  }

  .term-view.compact {
    font-size: 0.85rem;
  }

  .term-view :global(.katex) {
    white-space: nowrap;
  }
</style>
