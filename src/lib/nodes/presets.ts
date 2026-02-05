// Preset formulas for the graph editor

export interface Preset {
  name: string;
  formula: string;
  description: string;
}

export const presets: Preset[] = [
  {
    name: 'Simple Chain',
    formula: '(P) & (!P | Q) & (!Q | R)',
    description: 'Linear propagation P→Q→R',
  },
  {
    name: 'Diamond',
    formula: '(A) & (!A | B) & (!A | C) & (!B | !C | D)',
    description: 'A splits, B∧C merge to D',
  },
  {
    name: 'Goal Refutation',
    formula: '(P) & (!P | Q) & (!Q)',
    description: 'Unsatisfiable — goal triggered',
  },
  {
    name: 'Multiple Facts',
    formula: '(A) & (B) & (!A | !B | C) & (!C | D)',
    description: 'Two facts feed a junction',
  },
  {
    name: 'Long Chain',
    formula: '(A) & (!A | B) & (!B | C) & (!C | D) & (!D | E)',
    description: '5-step linear chain',
  },
  {
    name: 'Disjoint',
    formula: '(P) & (Q) & (!P | R) & (!Q | S)',
    description: 'Two independent subgraphs',
  },
  {
    name: 'Merge',
    formula: '(A) & (B) & (!A | C) & (!B | C) & (!C | D)',
    description: 'Two paths converge at C',
  },
  {
    name: 'Contradiction',
    formula: '(P) & (!P)',
    description: 'Immediate goal contradiction',
  },
];
