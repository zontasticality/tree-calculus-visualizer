// Horn formula validation and conversion utilities
import type { Prop } from './propositional';

// A literal is a variable or its negation
export type Literal =
  | { polarity: 'positive'; name: string }
  | { polarity: 'negative'; name: string };

// A clause is a disjunction of literals
export type Clause = Literal[];

// CNF is a conjunction of clauses
export type CNF = Clause[];

// A Horn clause has at most one positive literal
export type HornClause = {
  negatives: string[];  // antecedents (body)
  positive: string | null;  // consequent (head), null for goal clauses
};

// Horn formula is conjunction of Horn clauses
export type HornFormula = HornClause[];

// Validation result type
export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string; details?: unknown };

// Check if a Prop is a literal (variable or negated variable)
export function isLiteral(prop: Prop): ValidationResult<Literal> {
  if (prop.kind === 'var') {
    return { ok: true, value: { polarity: 'positive', name: prop.name } };
  }
  if (prop.kind === 'not' && prop.inner.kind === 'var') {
    return { ok: true, value: { polarity: 'negative', name: prop.inner.name } };
  }
  return { ok: false, error: 'Not a literal (must be a variable or negated variable)' };
}

// Flatten nested ORs into a list
function flattenOr(prop: Prop): Prop[] {
  if (prop.kind === 'or') {
    return [...flattenOr(prop.left), ...flattenOr(prop.right)];
  }
  return [prop];
}

// Flatten nested ANDs into a list
function flattenAnd(prop: Prop): Prop[] {
  if (prop.kind === 'and') {
    return [...flattenAnd(prop.left), ...flattenAnd(prop.right)];
  }
  return [prop];
}

// Check if a Prop is a valid clause (disjunction of literals)
export function isClause(prop: Prop): ValidationResult<Clause> {
  const disjuncts = flattenOr(prop);
  const literals: Literal[] = [];

  for (const d of disjuncts) {
    const result = isLiteral(d);
    if (!result.ok) {
      return { ok: false, error: `Invalid clause: ${result.error}`, details: d };
    }
    literals.push(result.value);
  }

  return { ok: true, value: literals };
}

// Check if a clause is a Horn clause (at most one positive literal)
export function isHornClause(clause: Clause): ValidationResult<HornClause> {
  const positives = clause.filter(l => l.polarity === 'positive');
  const negatives = clause.filter(l => l.polarity === 'negative');

  if (positives.length > 1) {
    return {
      ok: false,
      error: `Horn clause can have at most 1 positive literal, found ${positives.length}`,
      details: positives.map(p => p.name)
    };
  }

  return {
    ok: true,
    value: {
      negatives: negatives.map(n => n.name),
      positive: positives.length === 1 ? positives[0].name : null
    }
  };
}

// Check if a Prop is in CNF (conjunction of clauses)
export function isCNF(prop: Prop): ValidationResult<CNF> {
  const conjuncts = flattenAnd(prop);
  const clauses: Clause[] = [];

  for (const c of conjuncts) {
    const result = isClause(c);
    if (!result.ok) {
      return { ok: false, error: result.error, details: result.details };
    }
    clauses.push(result.value);
  }

  return { ok: true, value: clauses };
}

// Full validation: Prop -> Horn Formula
export function isHornFormula(prop: Prop): ValidationResult<HornFormula> {
  // First check CNF
  const cnfResult = isCNF(prop);
  if (!cnfResult.ok) {
    return { ok: false, error: `Not in CNF: ${cnfResult.error}`, details: cnfResult.details };
  }

  // Then check each clause is Horn
  const hornClauses: HornClause[] = [];
  for (let i = 0; i < cnfResult.value.length; i++) {
    const clause = cnfResult.value[i];
    const hornResult = isHornClause(clause);
    if (!hornResult.ok) {
      return {
        ok: false,
        error: `Clause ${i + 1}: ${hornResult.error}`,
        details: hornResult.details
      };
    }
    hornClauses.push(hornResult.value);
  }

  return { ok: true, value: hornClauses };
}

// Classify Horn clauses
export type ClauseType = 'fact' | 'rule' | 'goal' | 'empty';

export function classifyHornClause(clause: HornClause): ClauseType {
  if (clause.positive === null && clause.negatives.length === 0) {
    return 'empty';  // Empty clause (contradiction)
  }
  if (clause.positive === null) {
    return 'goal';   // ¬A ∨ ¬B ∨ ... (query/goal)
  }
  if (clause.negatives.length === 0) {
    return 'fact';   // Just P (unconditional fact)
  }
  return 'rule';     // ¬A ∨ ¬B ∨ ... ∨ P (implication: A ∧ B ∧ ... → P)
}

// Convert Horn clause to implication form for display
export function hornClauseToImplication(clause: HornClause): string {
  const type = classifyHornClause(clause);
  switch (type) {
    case 'empty':
      return '⊥ (contradiction)';
    case 'fact':
      return clause.positive!;
    case 'goal':
      return `${clause.negatives.join(' ∧ ')} → ⊥`;
    case 'rule':
      return `${clause.negatives.join(' ∧ ')} → ${clause.positive}`;
  }
}

// Convert Horn clause to TeX implication form
export function hornClauseToTexImplication(clause: HornClause): string {
  const type = classifyHornClause(clause);
  switch (type) {
    case 'empty':
      return '\\bot';
    case 'fact':
      return clause.positive!;
    case 'goal':
      return `${clause.negatives.join(' \\land ')} \\to \\bot`;
    case 'rule':
      return `${clause.negatives.join(' \\land ')} \\to ${clause.positive}`;
  }
}
