<script lang="ts">
  import type { Prop } from '$lib/ast/propositional';
  import katex from 'katex';

  let { formula, compact = false }: { formula: Prop; compact?: boolean } = $props();

  // Convert propositional formula to type notation
  // Under Curry-Howard:
  // - ∧ (and) becomes × (product type)
  // - ∨ (or) becomes + (sum type)
  // - → (implies) stays → (function type)
  // - ¬ (not) becomes → ⊥ (function to void)
  function toTypeTex(prop: Prop, parentPrecedence: number = 0): string {
    const wrap = (s: string, myPrecedence: number) =>
      myPrecedence < parentPrecedence ? `(${s})` : s;

    switch (prop.kind) {
      case 'var':
        return prop.name;
      case 'true':
        return '\\mathbf{1}'; // Unit type
      case 'false':
        return '\\mathbf{0}'; // Void type
      case 'not':
        // ¬A = A → ⊥
        return `${toTypeTex(prop.inner, 2)} \\to \\mathbf{0}`;
      case 'and':
        return wrap(`${toTypeTex(prop.left, 4)} \\times ${toTypeTex(prop.right, 4)}`, 3);
      case 'or':
        return wrap(`${toTypeTex(prop.left, 3)} + ${toTypeTex(prop.right, 3)}`, 2);
      case 'implies':
        return wrap(`${toTypeTex(prop.left, 2)} \\to ${toTypeTex(prop.right, 1)}`, 1);
      case 'iff':
        // A ↔ B = (A → B) × (B → A)
        return wrap(
          `(${toTypeTex(prop.left, 2)} \\to ${toTypeTex(prop.right, 1)}) \\times (${toTypeTex(prop.right, 2)} \\to ${toTypeTex(prop.left, 1)})`,
          3
        );
    }
  }

  const typeHtml = $derived.by(() => {
    const tex = toTypeTex(formula);
    return katex.renderToString(tex, {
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
    <table class="type-legend">
      <tbody>
        <tr><td>×</td><td>product (pair)</td></tr>
        <tr><td>+</td><td>sum (either)</td></tr>
        <tr><td>→</td><td>function</td></tr>
        <tr><td><b>1</b></td><td>unit</td></tr>
        <tr><td><b>0</b></td><td>void</td></tr>
      </tbody>
    </table>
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
  }

  .type-legend {
    margin: 0 auto;
    border-collapse: collapse;
  }

  .type-legend td {
    padding: 0.1rem 0.5rem;
  }

  .type-legend td:first-child {
    font-family: 'Times New Roman', serif;
    font-size: 1.1em;
    text-align: center;
  }

  .type-legend td:last-child {
    color: #888;
    font-size: 0.9em;
  }

  .type-view.compact .type-explanation {
    display: none;
  }
</style>
