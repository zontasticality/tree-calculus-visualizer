<script lang="ts">
  import type { Prop } from '$lib/ast/propositional';
  import { toTex } from '$lib/ast/propositional';
  import katex from 'katex';

  let { formula, compact = false }: { formula: Prop; compact?: boolean } = $props();

  // Under Curry-Howard, a propositional formula IS a type.
  // A : τ means "a is a proof of τ" or "a has type τ"
  const typeHtml = $derived.by(() => {
    const tex = toTex(formula);
    // Show as a type annotation: τ
    const typeAnnotation = `\\tau : ${tex}`;
    return katex.renderToString(typeAnnotation, {
      throwOnError: false,
      displayMode: !compact,
    });
  });
</script>

<div class="type-view" class:compact>
  <div class="type-header">Curry-Howard Type</div>
  <div class="type-display">
    {@html typeHtml}
  </div>
  <div class="type-explanation">
    The formula represents a type. A proof term inhabiting this type would demonstrate the proposition.
  </div>
</div>

<style>
  .type-view {
    padding: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .type-view.compact {
    font-size: 0.8rem;
    gap: 0.25rem;
  }

  .type-header {
    font-size: 0.7rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    color: #888;
  }

  .type-display {
    display: flex;
    justify-content: center;
    overflow: auto;
  }

  .type-explanation {
    font-size: 0.75rem;
    color: #666;
    font-style: italic;
    text-align: center;
  }

  .type-view.compact .type-explanation {
    display: none;
  }
</style>
