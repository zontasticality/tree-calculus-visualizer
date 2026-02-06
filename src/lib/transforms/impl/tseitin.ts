// Tseitin transformation: convert any formula to equisatisfiable CNF
// Uses auxiliary variables to keep CNF size linear in input formula size

import type { Prop } from '$lib/ast/propositional';
import { pVar } from '$lib/ast/propositional';
import type { CNF, Clause, Literal } from '$lib/ast/horn';
import type { AlgorithmTrace } from '../trace';
import { createTrace, addStep } from '../trace';

// Tseitin transformation state for animation
export interface TseitinState {
  // Map from subformula string representation to aux variable name
  auxVars: Map<string, string>;
  // Clauses generated so far
  generatedClauses: Clause[];
  // Current subformula being processed (null when done)
  currentSubformula: string | null;
  // Description of the encoding being generated
  encodingDescription: string | null;
}

export interface TseitinResult {
  cnf: CNF;
  trace: AlgorithmTrace<TseitinState>;
  auxVarMap: Map<string, string>;
}

// Helper to create literals
function posLit(name: string): Literal {
  return { polarity: 'positive', name };
}

function negLit(name: string): Literal {
  return { polarity: 'negative', name };
}

// Generate a unique key for a subformula for memoization
function formulaKey(prop: Prop): string {
  switch (prop.kind) {
    case 'var': return `v:${prop.name}`;
    case 'true': return 't';
    case 'false': return 'f';
    case 'not': return `!${formulaKey(prop.inner)}`;
    case 'and': return `(${formulaKey(prop.left)}&${formulaKey(prop.right)})`;
    case 'or': return `(${formulaKey(prop.left)}|${formulaKey(prop.right)})`;
    case 'implies': return `(${formulaKey(prop.left)}>${formulaKey(prop.right)})`;
    case 'iff': return `(${formulaKey(prop.left)}=${formulaKey(prop.right)})`;
  }
}

// Human-readable subformula representation
function formulaStr(prop: Prop): string {
  switch (prop.kind) {
    case 'var': return prop.name;
    case 'true': return 'T';
    case 'false': return 'F';
    case 'not': return `~${formulaStr(prop.inner)}`;
    case 'and': return `(${formulaStr(prop.left)} & ${formulaStr(prop.right)})`;
    case 'or': return `(${formulaStr(prop.left)} | ${formulaStr(prop.right)})`;
    case 'implies': return `(${formulaStr(prop.left)} -> ${formulaStr(prop.right)})`;
    case 'iff': return `(${formulaStr(prop.left)} <-> ${formulaStr(prop.right)})`;
  }
}

/**
 * Perform Tseitin transformation with step-by-step trace
 *
 * The transformation works by:
 * 1. Traversing the formula bottom-up
 * 2. For each subformula, creating an auxiliary variable
 * 3. Adding clauses that encode: aux <-> subformula
 * 4. Adding a unit clause for the root auxiliary variable
 */
export function tseitinTransform(formula: Prop): TseitinResult {
  let trace = createTrace<TseitinState>();
  const auxVars = new Map<string, string>();
  const clauses: Clause[] = [];
  let auxCounter = 0;

  // Create initial state
  trace = addStep(
    trace,
    'Starting Tseitin transformation',
    {
      auxVars: new Map(auxVars),
      generatedClauses: [...clauses],
      currentSubformula: formulaStr(formula),
      encodingDescription: null,
    }
  );

  // Get or create auxiliary variable for a subformula
  function getAux(prop: Prop): string {
    const key = formulaKey(prop);

    // Variables map to themselves
    if (prop.kind === 'var') {
      return prop.name;
    }

    // Check if we already have an aux var
    if (auxVars.has(key)) {
      return auxVars.get(key)!;
    }

    // Create new aux var
    const auxName = `t${auxCounter++}`;
    auxVars.set(key, auxName);
    return auxName;
  }

  // Add clauses encoding: aux <-> subformula
  function encodeSubformula(prop: Prop): string {
    // Variables don't need encoding
    if (prop.kind === 'var') {
      return prop.name;
    }

    // True/False constants
    if (prop.kind === 'true') {
      const aux = getAux(prop);
      // aux <-> T means aux must be true
      clauses.push([posLit(aux)]);
      trace = addStep(
        trace,
        `Encoding constant T with ${aux}`,
        {
          auxVars: new Map(auxVars),
          generatedClauses: [...clauses],
          currentSubformula: 'T',
          encodingDescription: `${aux} (unit clause)`,
        },
        { clauses: [clauses.length - 1] }
      );
      return aux;
    }

    if (prop.kind === 'false') {
      const aux = getAux(prop);
      // aux <-> F means aux must be false
      clauses.push([negLit(aux)]);
      trace = addStep(
        trace,
        `Encoding constant F with ${aux}`,
        {
          auxVars: new Map(auxVars),
          generatedClauses: [...clauses],
          currentSubformula: 'F',
          encodingDescription: `~${aux} (unit clause)`,
        },
        { clauses: [clauses.length - 1] }
      );
      return aux;
    }

    // Recursively encode children first
    switch (prop.kind) {
      case 'not': {
        const inner = encodeSubformula(prop.inner);
        const aux = getAux(prop);

        // aux <-> ~inner
        // Equivalent to: (aux | inner) & (~aux | ~inner)
        const startIdx = clauses.length;
        clauses.push([posLit(aux), posLit(inner)]);     // aux | inner
        clauses.push([negLit(aux), negLit(inner)]);     // ~aux | ~inner

        trace = addStep(
          trace,
          `Encoding NOT: ${aux} <-> ~${inner}`,
          {
            auxVars: new Map(auxVars),
            generatedClauses: [...clauses],
            currentSubformula: formulaStr(prop),
            encodingDescription: `(${aux} | ${inner}) & (~${aux} | ~${inner})`,
          },
          { clauses: [startIdx, startIdx + 1] }
        );
        return aux;
      }

      case 'and': {
        const left = encodeSubformula(prop.left);
        const right = encodeSubformula(prop.right);
        const aux = getAux(prop);

        // aux <-> (left & right)
        // Equivalent to: (~aux | left) & (~aux | right) & (aux | ~left | ~right)
        const startIdx = clauses.length;
        clauses.push([negLit(aux), posLit(left)]);      // ~aux | left
        clauses.push([negLit(aux), posLit(right)]);     // ~aux | right
        clauses.push([posLit(aux), negLit(left), negLit(right)]); // aux | ~left | ~right

        trace = addStep(
          trace,
          `Encoding AND: ${aux} <-> (${left} & ${right})`,
          {
            auxVars: new Map(auxVars),
            generatedClauses: [...clauses],
            currentSubformula: formulaStr(prop),
            encodingDescription: `(~${aux} | ${left}) & (~${aux} | ${right}) & (${aux} | ~${left} | ~${right})`,
          },
          { clauses: [startIdx, startIdx + 1, startIdx + 2] }
        );
        return aux;
      }

      case 'or': {
        const left = encodeSubformula(prop.left);
        const right = encodeSubformula(prop.right);
        const aux = getAux(prop);

        // aux <-> (left | right)
        // Equivalent to: (aux | ~left) & (aux | ~right) & (~aux | left | right)
        const startIdx = clauses.length;
        clauses.push([posLit(aux), negLit(left)]);      // aux | ~left
        clauses.push([posLit(aux), negLit(right)]);     // aux | ~right
        clauses.push([negLit(aux), posLit(left), posLit(right)]); // ~aux | left | right

        trace = addStep(
          trace,
          `Encoding OR: ${aux} <-> (${left} | ${right})`,
          {
            auxVars: new Map(auxVars),
            generatedClauses: [...clauses],
            currentSubformula: formulaStr(prop),
            encodingDescription: `(${aux} | ~${left}) & (${aux} | ~${right}) & (~${aux} | ${left} | ${right})`,
          },
          { clauses: [startIdx, startIdx + 1, startIdx + 2] }
        );
        return aux;
      }

      case 'implies': {
        const left = encodeSubformula(prop.left);
        const right = encodeSubformula(prop.right);
        const aux = getAux(prop);

        // aux <-> (left -> right) = aux <-> (~left | right)
        // Equivalent to: (aux | left) & (aux | ~right) & (~aux | ~left | right)
        const startIdx = clauses.length;
        clauses.push([posLit(aux), posLit(left)]);      // aux | left
        clauses.push([posLit(aux), negLit(right)]);     // aux | ~right
        clauses.push([negLit(aux), negLit(left), posLit(right)]); // ~aux | ~left | right

        trace = addStep(
          trace,
          `Encoding IMPLIES: ${aux} <-> (${left} -> ${right})`,
          {
            auxVars: new Map(auxVars),
            generatedClauses: [...clauses],
            currentSubformula: formulaStr(prop),
            encodingDescription: `(${aux} | ${left}) & (${aux} | ~${right}) & (~${aux} | ~${left} | ${right})`,
          },
          { clauses: [startIdx, startIdx + 1, startIdx + 2] }
        );
        return aux;
      }

      case 'iff': {
        const left = encodeSubformula(prop.left);
        const right = encodeSubformula(prop.right);
        const aux = getAux(prop);

        // aux <-> (left <-> right)
        // Equivalent to: (~aux | ~left | right) & (~aux | left | ~right) &
        //                (aux | ~left | ~right) & (aux | left | right)
        const startIdx = clauses.length;
        clauses.push([negLit(aux), negLit(left), posLit(right)]); // ~aux | ~left | right
        clauses.push([negLit(aux), posLit(left), negLit(right)]); // ~aux | left | ~right
        clauses.push([posLit(aux), negLit(left), negLit(right)]); // aux | ~left | ~right
        clauses.push([posLit(aux), posLit(left), posLit(right)]); // aux | left | right

        trace = addStep(
          trace,
          `Encoding IFF: ${aux} <-> (${left} <-> ${right})`,
          {
            auxVars: new Map(auxVars),
            generatedClauses: [...clauses],
            currentSubformula: formulaStr(prop),
            encodingDescription: `4 clauses for equivalence`,
          },
          { clauses: [startIdx, startIdx + 1, startIdx + 2, startIdx + 3] }
        );
        return aux;
      }
    }
  }

  // Process the formula
  const rootAux = encodeSubformula(formula);

  // Add unit clause for root (formula must be true)
  const unitIdx = clauses.length;
  clauses.push([posLit(rootAux)]);

  trace = addStep(
    trace,
    `Adding root unit clause: ${rootAux}`,
    {
      auxVars: new Map(auxVars),
      generatedClauses: [...clauses],
      currentSubformula: null,
      encodingDescription: `${rootAux} (root must be true)`,
    },
    { clauses: [unitIdx] }
  );

  // Final state
  trace = addStep(
    trace,
    `Tseitin complete: ${clauses.length} clauses, ${auxCounter} auxiliary variables`,
    {
      auxVars: new Map(auxVars),
      generatedClauses: [...clauses],
      currentSubformula: null,
      encodingDescription: null,
    }
  );

  return {
    cnf: clauses,
    trace,
    auxVarMap: auxVars,
  };
}
