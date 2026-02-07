<script lang="ts">
  import { onDestroy } from 'svelte';
  import type { AlgorithmTrace } from '$lib/transforms/trace';
  import { canStepBack, canStepForward, getCurrentStep } from '$lib/transforms/trace';

  let {
    trace,
    onStep,
  }: {
    trace: AlgorithmTrace<unknown>;
    onStep: (index: number) => void;
  } = $props();

  let playing = $state(false);
  let playInterval: ReturnType<typeof setInterval> | null = null;

  const currentStep = $derived(getCurrentStep(trace));

  function stepBack() {
    if (canStepBack(trace)) {
      onStep(trace.currentStepIndex - 1);
    }
  }

  function stepForward() {
    if (canStepForward(trace)) {
      onStep(trace.currentStepIndex + 1);
    }
  }

  function goToStart() {
    onStep(0);
    stopPlaying();
  }

  function goToEnd() {
    onStep(trace.steps.length - 1);
    stopPlaying();
  }

  function togglePlay() {
    if (playing) {
      stopPlaying();
    } else {
      startPlaying();
    }
  }

  function startPlaying() {
    playing = true;
    playInterval = setInterval(() => {
      if (!canStepForward(trace)) {
        stopPlaying();
        return;
      }
      onStep(trace.currentStepIndex + 1);
    }, 800);
  }

  function stopPlaying() {
    playing = false;
    if (playInterval) {
      clearInterval(playInterval);
      playInterval = null;
    }
  }

  function handleSliderInput(e: Event) {
    const target = e.target as HTMLInputElement;
    onStep(parseInt(target.value, 10));
    stopPlaying();
  }

  onDestroy(() => {
    if (playInterval) {
      clearInterval(playInterval);
      playInterval = null;
    }
  });
</script>

<div class="scrubber">
  <div class="controls">
    <button onclick={goToStart} disabled={!canStepBack(trace)} title="Go to start">|◀</button>
    <button onclick={stepBack} disabled={!canStepBack(trace)} title="Step back">◀</button>
    <button onclick={togglePlay} title={playing ? 'Pause' : 'Play'}>
      {playing ? '⏸' : '▶'}
    </button>
    <button onclick={stepForward} disabled={!canStepForward(trace)} title="Step forward">▶</button>
    <button onclick={goToEnd} disabled={!canStepForward(trace)} title="Go to end">▶|</button>
  </div>

  <div class="slider-container">
    <input
      type="range"
      min="0"
      max={trace.steps.length - 1}
      value={trace.currentStepIndex}
      oninput={handleSliderInput}
      aria-label="Algorithm trace step"
    />
    <span class="step-counter">{trace.currentStepIndex + 1}/{trace.steps.length}</span>
  </div>

  {#if currentStep}
    <p class="description">{currentStep.description}</p>
  {/if}
</div>

<style>
  .scrubber {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.75rem;
    background: #f8f8f8;
    border-radius: 6px;
    border: 1px solid #ddd;
  }

  .controls {
    display: flex;
    gap: 0.3rem;
    justify-content: center;
  }

  .controls button {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: #fff;
    cursor: pointer;
    font-size: 0.85rem;
    color: #333;
    transition: all 0.15s;
  }

  .controls button:hover:not(:disabled) {
    background: #eee;
    border-color: #999;
  }

  .controls button:disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  .slider-container {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  input[type="range"] {
    flex: 1;
    height: 6px;
    -webkit-appearance: none;
    appearance: none;
    background: #ddd;
    border-radius: 3px;
    outline: none;
  }

  input[type="range"]::-webkit-slider-thumb {
    -webkit-appearance: none;
    appearance: none;
    width: 14px;
    height: 14px;
    background: #667eea;
    border-radius: 50%;
    cursor: pointer;
  }

  input[type="range"]::-moz-range-thumb {
    width: 14px;
    height: 14px;
    background: #667eea;
    border-radius: 50%;
    cursor: pointer;
    border: none;
  }

  .step-counter {
    font-size: 0.8rem;
    color: #666;
    white-space: nowrap;
    min-width: 3rem;
    text-align: right;
  }

  .description {
    margin: 0;
    font-size: 0.85rem;
    color: #444;
    text-align: center;
  }
</style>
