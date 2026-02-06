<script lang="ts">
  import type { CombTerm } from '$lib/ast/combinator';
  import { combToTex, getCombinatorType } from '$lib/ast/combinator';
  import katex from 'katex';

  let { term, compact = false }: { term: CombTerm; compact?: boolean } = $props();

  // Type inference for combinator terms (simplified)
  // Uses Hindley-Milner style typing with principal types for S, K, I

  interface TypeVar {
    kind: 'var';
    name: string;
  }

  interface FunctionType {
    kind: 'fn';
    from: Type;
    to: Type;
  }

  type Type = TypeVar | FunctionType;

  let typeVarCounter = 0;

  function freshTypeVar(): TypeVar {
    return { kind: 'var', name: `t${typeVarCounter++}` };
  }

  function typeToTex(t: Type): string {
    if (t.kind === 'var') {
      return t.name;
    }
    const from = t.from.kind === 'fn' ? `(${typeToTex(t.from)})` : typeToTex(t.from);
    return `${from} \\to ${typeToTex(t.to)}`;
  }

  // Type substitution
  type Substitution = Map<string, Type>;

  function applySubst(subst: Substitution, t: Type): Type {
    if (t.kind === 'var') {
      return subst.get(t.name) ?? t;
    }
    return {
      kind: 'fn',
      from: applySubst(subst, t.from),
      to: applySubst(subst, t.to),
    };
  }

  function composeSubst(s1: Substitution, s2: Substitution): Substitution {
    const result = new Map<string, Type>();
    for (const [k, v] of s2) {
      result.set(k, applySubst(s1, v));
    }
    for (const [k, v] of s1) {
      if (!result.has(k)) {
        result.set(k, v);
      }
    }
    return result;
  }

  // Unification
  function occursIn(name: string, t: Type): boolean {
    if (t.kind === 'var') return t.name === name;
    return occursIn(name, t.from) || occursIn(name, t.to);
  }

  function unify(t1: Type, t2: Type): Substitution | null {
    if (t1.kind === 'var') {
      if (t1.name === (t2.kind === 'var' ? t2.name : '')) return new Map();
      if (t2.kind === 'var' && t1.name === t2.name) return new Map();
      if (occursIn(t1.name, t2)) return null;
      return new Map([[t1.name, t2]]);
    }
    if (t2.kind === 'var') {
      if (occursIn(t2.name, t1)) return null;
      return new Map([[t2.name, t1]]);
    }
    // Both are function types
    const s1 = unify(t1.from, t2.from);
    if (s1 === null) return null;
    const s2 = unify(applySubst(s1, t1.to), applySubst(s1, t2.to));
    if (s2 === null) return null;
    return composeSubst(s2, s1);
  }

  // Type inference
  interface TypeResult {
    type: Type;
    subst: Substitution;
  }

  function inferType(term: CombTerm, env: Map<string, Type>): TypeResult | null {
    typeVarCounter = 0;

    function infer(t: CombTerm, e: Map<string, Type>): TypeResult | null {
      switch (t.kind) {
        case 'var': {
          const varType = e.get(t.name);
          if (!varType) {
            // Free variable, assign fresh type
            return { type: freshTypeVar(), subst: new Map() };
          }
          return { type: varType, subst: new Map() };
        }

        case 'I': {
          // I : a -> a
          const a = freshTypeVar();
          return { type: { kind: 'fn', from: a, to: a }, subst: new Map() };
        }

        case 'K': {
          // K : a -> b -> a
          const a = freshTypeVar();
          const b = freshTypeVar();
          return {
            type: { kind: 'fn', from: a, to: { kind: 'fn', from: b, to: a } },
            subst: new Map(),
          };
        }

        case 'S': {
          // S : (a -> b -> c) -> (a -> b) -> a -> c
          const a = freshTypeVar();
          const b = freshTypeVar();
          const c = freshTypeVar();
          return {
            type: {
              kind: 'fn',
              from: { kind: 'fn', from: a, to: { kind: 'fn', from: b, to: c } },
              to: {
                kind: 'fn',
                from: { kind: 'fn', from: a, to: b },
                to: { kind: 'fn', from: a, to: c },
              },
            },
            subst: new Map(),
          };
        }

        case 'app': {
          const leftResult = infer(t.left, e);
          if (!leftResult) return null;

          const e2 = new Map(e);
          const rightResult = infer(t.right, e2);
          if (!rightResult) return null;

          const resultType = freshTypeVar();
          const expectedFnType: Type = {
            kind: 'fn',
            from: applySubst(rightResult.subst, rightResult.type),
            to: resultType,
          };

          const s3 = unify(applySubst(rightResult.subst, leftResult.type), expectedFnType);
          if (s3 === null) return null;

          const finalSubst = composeSubst(s3, composeSubst(rightResult.subst, leftResult.subst));
          return {
            type: applySubst(s3, resultType),
            subst: finalSubst,
          };
        }
      }
    }

    return infer(term, env);
  }

  // Infer and render type
  const typeInfo = $derived.by(() => {
    const result = inferType(term, new Map());
    if (!result) return null;
    return {
      type: result.type,
      tex: typeToTex(result.type),
    };
  });

  const termTex = $derived(combToTex(term));

  const html = $derived.by(() => {
    if (!typeInfo) {
      return katex.renderToString('\\text{Type error}', { throwOnError: false });
    }
    const tex = `${termTex} : ${typeInfo.tex}`;
    return katex.renderToString(tex, { throwOnError: false, displayMode: !compact });
  });

  // Principal types for base combinators
  const principalTypes = [
    { combinator: 'I', type: 'a \\to a' },
    { combinator: 'K', type: 'a \\to b \\to a' },
    { combinator: 'S', type: '(a \\to b \\to c) \\to (a \\to b) \\to a \\to c' },
  ];
</script>

<div class="type-derivation-view" class:compact>
  <div class="main-type">
    {@html html}
  </div>

  <div class="divider"></div>

  <div class="principal-types">
    <h4>Principal Types</h4>
    <div class="types-list">
      {#each principalTypes as pt}
        <div class="type-entry">
          <span class="combinator">{@html katex.renderToString(`\\mathbf{${pt.combinator}}`, { throwOnError: false })}</span>
          <span class="colon">:</span>
          <span class="type">{@html katex.renderToString(pt.type, { throwOnError: false })}</span>
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .type-derivation-view {
    display: flex;
    flex-direction: column;
    padding: 0.5rem;
    overflow: hidden;
    height: 100%;
    font-size: 0.75rem;
  }

  .compact {
    font-size: 0.65rem;
  }

  .main-type {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
    background: var(--color-bg-secondary, #f5f5f5);
    border-radius: 4px;
    min-height: 60px;
  }

  .divider {
    height: 1px;
    background: var(--color-border, #ddd);
    margin: 0.75rem 0;
  }

  .principal-types {
    flex: 1;
    overflow-y: auto;
  }

  .principal-types h4 {
    margin: 0 0 0.5rem 0;
    font-size: 0.7rem;
    color: var(--color-text-muted, #666);
    text-transform: uppercase;
    letter-spacing: 0.05em;
  }

  .types-list {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .type-entry {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.25rem;
    border-radius: 2px;
  }

  .type-entry:hover {
    background: var(--color-bg-tertiary, #f0f0f0);
  }

  .combinator {
    font-weight: bold;
    min-width: 1.5rem;
  }

  .colon {
    color: var(--color-text-muted, #666);
  }

  .type {
    flex: 1;
  }
</style>
