// Algorithm trace system for animated transformations

export interface TraceStep<S> {
  description: string;
  state: S;
  highlights?: {
    nodes?: string[];
    clauses?: number[];
  };
}

export interface AlgorithmTrace<S> {
  steps: TraceStep<S>[];
  currentStepIndex: number;
}

export function createTrace<S>(): AlgorithmTrace<S> {
  return {
    steps: [],
    currentStepIndex: 0,
  };
}

export function addStep<S>(
  trace: AlgorithmTrace<S>,
  description: string,
  state: S,
  highlights?: TraceStep<S>['highlights']
): AlgorithmTrace<S> {
  return {
    ...trace,
    steps: [...trace.steps, { description, state, highlights }],
  };
}

export function goToStep<S>(trace: AlgorithmTrace<S>, index: number): AlgorithmTrace<S> {
  const clampedIndex = Math.max(0, Math.min(index, trace.steps.length - 1));
  return {
    ...trace,
    currentStepIndex: clampedIndex,
  };
}

export function getCurrentStep<S>(trace: AlgorithmTrace<S>): TraceStep<S> | undefined {
  return trace.steps[trace.currentStepIndex];
}

export function stepForward<S>(trace: AlgorithmTrace<S>): AlgorithmTrace<S> {
  return goToStep(trace, trace.currentStepIndex + 1);
}

export function stepBack<S>(trace: AlgorithmTrace<S>): AlgorithmTrace<S> {
  return goToStep(trace, trace.currentStepIndex - 1);
}

export function canStepForward<S>(trace: AlgorithmTrace<S>): boolean {
  return trace.currentStepIndex < trace.steps.length - 1;
}

export function canStepBack<S>(trace: AlgorithmTrace<S>): boolean {
  return trace.currentStepIndex > 0;
}
