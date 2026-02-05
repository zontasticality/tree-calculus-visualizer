<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import { EditorView, keymap } from '@codemirror/view';
  import { EditorState } from '@codemirror/state';
  import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
  import { syntaxHighlighting, defaultHighlightStyle, bracketMatching } from '@codemirror/language';
  import type { LanguageSupport } from '@codemirror/language';

  let {
    value = $bindable(''),
    language,
    oninput
  }: {
    value?: string;
    language?: LanguageSupport;
    oninput?: (value: string) => void;
  } = $props();

  let container: HTMLDivElement;
  let view: EditorView | undefined;

  onMount(() => {
    const extensions = [
      history(),
      bracketMatching(),
      syntaxHighlighting(defaultHighlightStyle),
      keymap.of([...defaultKeymap, ...historyKeymap]),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) {
          const newValue = update.state.doc.toString();
          value = newValue;
          oninput?.(newValue);
        }
      }),
      // Single-line mode: replace Enter with no-op
      keymap.of([{
        key: 'Enter',
        run: () => true
      }]),
      // Minimal theme to match existing UI
      EditorView.theme({
        '&': {
          fontSize: '1.1rem',
          fontFamily: "'Fira Code', 'Monaco', 'Consolas', monospace",
          background: '#fff',
          border: '1px solid #bbb',
          borderRadius: '8px',
        },
        '&.cm-focused': {
          outline: 'none',
          borderColor: '#667eea',
          boxShadow: '0 0 0 3px rgba(102, 126, 234, 0.2)',
        },
        '.cm-scroller': {
          overflow: 'hidden',
        },
        '.cm-content': {
          padding: '0.75rem 1rem',
          caretColor: '#222',
        },
        '.cm-line': {
          padding: '0',
        },
        '.cm-gutters': {
          display: 'none',
        },
        '.cm-activeLine': {
          backgroundColor: 'transparent',
        },
      }),
    ];

    if (language) {
      extensions.unshift(language);
    }

    const state = EditorState.create({
      doc: value,
      extensions
    });

    view = new EditorView({
      state,
      parent: container
    });
  });

  onDestroy(() => {
    view?.destroy();
  });

  // Sync external value changes into the editor
  $effect(() => {
    if (view && value !== view.state.doc.toString()) {
      view.dispatch({
        changes: { from: 0, to: view.state.doc.length, insert: value }
      });
    }
  });
</script>

<div bind:this={container} class="cm-wrapper"></div>

<style>
  .cm-wrapper {
    width: 100%;
  }
</style>
