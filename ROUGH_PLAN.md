# Tree Calculus Visualizer - Rough Plan

## Goal

Investigate logic and the tree calculus by building up a library of various language ASTs, parsers, reducers, type checkers, etc. to be shared by a variety of different visualizations of regular logical concepts (Hilbert systems, Tseitin transformations) with the goal of building up from these foundations to understand the tree calculus and its type system.

---

## Phase 1: Foundations - Propositional Logic ✅

### 1.1 Core AST Library
- [x] Define propositional logic AST (variables, negation, conjunction, disjunction, implication, biconditional)
- [x] Lezer parser for propositional formulas (text → AST) with CodeMirror 6 integration
- [x] Pretty printer / KaTeX renderer (AST → LaTeX)
- [x] AST tree visualization (interactive SVG)

### 1.2 Truth Tables & Semantics
- [x] Truth table generator with pagination
- [x] Formula evaluator
- [x] Tautology/satisfiability checker (shown in truth table view)

### 1.3 CNF & Horn Formulas
- [x] CNF/Horn clause AST with validation
- [x] Horn clause classification (facts, rules, goals)
- [x] Direct formula → CNF conversion
- [x] Tseitin transformation with step-by-step trace animation

### 1.4 Transformation Graph Editor
- [x] SvelteFlow-based node graph with drag-to-transform
- [x] Transform picker (drag from handle → drop on canvas → select transform)
- [x] Zoom-to-node focus (double-click to expand, ESC to collapse)
- [x] Properties panel with trace scrubber
- [x] 8 Horn formula presets

---

## Phase 2: SAT Solving & Combinatory Logic ✅

### 2.1 SAT Algorithms
- [x] HornSAT forward-chaining solver with trace
- [x] Resolution refutation with proof DAG construction
- [x] DPLL with unit propagation, pure literal elimination, backtracking
- [x] 2-SAT via implication graph and SCC analysis

### 2.2 SAT Visualizations
- [x] Clause list view
- [x] Factor graph (D3-force) view
- [x] Resolution DAG view
- [x] Assignment view (DPLL decision stack)
- [x] Implication graph view (2-SAT SCCs)

### 2.3 Combinatory Logic (Curry-Howard Bridge)
- [x] SKI combinator AST with S, K, I, application
- [x] Bracket abstraction (standard + optimized with eta reduction)
- [x] Reduction engine with step tracking
- [x] Hindley-Milner style type inference
- [x] Bracket abstraction transform (formula → combinator proof term)

### 2.4 Combinator Visualizations
- [x] Term view (KaTeX)
- [x] Reduction view (step-by-step with rule labels)
- [x] Type derivation view

---

## Phase 3: First-Order Logic

### 3.1 Extended AST
- [ ] Terms (variables, constants, function applications)
- [ ] Quantifiers (∀, ∃)
- [ ] Predicates and relations
- [ ] Parser extension

### 3.2 Semantics
- [ ] Structure/interpretation definitions
- [ ] Variable assignment
- [ ] Formula evaluation under interpretations

### 3.3 Proof Systems
- [ ] Hilbert-style axiom schemas + modus ponens
- [ ] Interactive proof builder UI
- [ ] Proof verifier
- [ ] Natural deduction rules for quantifiers
- [ ] Unification algorithm
- [ ] Substitution handling

---

## Phase 4: Lambda Calculus

### 4.1 Untyped Lambda Calculus
- [ ] Lambda term AST
- [ ] Parser for lambda expressions
- [ ] Alpha equivalence
- [ ] Substitution (capture-avoiding)
- [ ] Beta reduction (step-by-step visualization)
- [ ] Reduction strategies (normal order, applicative order)

### 4.2 Simply Typed Lambda Calculus (STLC)
- [ ] Type AST (base types, arrow types)
- [ ] Type annotations
- [ ] Type inference (Hindley-Milner style)
- [ ] Type checking

### 4.3 Church Encodings
- [ ] Booleans
- [ ] Natural numbers (Church numerals)
- [ ] Pairs and lists
- [ ] Visualization of encodings

---

## Phase 5: Tree Calculus

### 5.1 Core Tree Calculus
- [ ] Tree AST (leaf, stem, fork)
- [ ] Parser for tree expressions
- [ ] Reduction rules
- [ ] Step-by-step reducer with tree visualization

### 5.2 Encodings in Tree Calculus
- [ ] Booleans
- [ ] Natural numbers
- [ ] Lambda terms
- [ ] Combinators as trees

### 5.3 SKI → Tree Translation
- [ ] Understanding combinators as tree operations
- [ ] Translation visualizer
- [ ] Comparison of term sizes

### 5.4 Type System
- [ ] Study and implement the tree calculus type system
- [ ] Type checker
- [ ] Type inference (if decidable)
- [ ] Visualization of types as trees

### 5.5 Advanced Topics
- [ ] Self-interpretation
- [ ] Universality proofs
- [ ] Comparison with other models of computation

---

## Shared Infrastructure

### Visualization Components
- [x] Generic tree renderer (SVG)
- [x] Step-by-step reduction animator (AlgorithmTrace framework)
- [ ] Side-by-side comparison view
- [x] Interactive node selection and highlighting

### UI Components
- [x] Code editor with syntax highlighting (CodeMirror 6 + Lezer)
- [x] Split pane layouts (paneforge)
- [ ] Theme support (light/dark)
- [ ] Export/import of expressions

### Core Utilities
- [x] AST traversal utilities (toTex, getVars, evaluate, etc.)
- [x] Pretty printing via KaTeX
- [x] Lezer-based parser
- [x] Reduction strategy framework (combinator reducer)

---

## Architecture

```
src/
├── lib/
│   ├── ast/                 # AST definitions
│   │   ├── propositional.ts   ✅
│   │   ├── horn.ts            ✅
│   │   └── combinator.ts      ✅
│   ├── parser/              # Parsers
│   │   ├── propositional.grammar  ✅ (Lezer)
│   │   ├── lezer-bridge.ts    ✅
│   │   ├── prop-language.ts   ✅ (CodeMirror)
│   │   └── highlight.ts       ✅
│   ├── nodes/               # Graph node system
│   │   ├── types.ts           ✅ (3 node kinds, 12 view types)
│   │   ├── factory.ts         ✅
│   │   └── presets.ts         ✅ (8 presets)
│   ├── transforms/          # Transform algorithms
│   │   ├── types.ts           ✅
│   │   ├── trace.ts           ✅ (AlgorithmTrace)
│   │   ├── registry.ts        ✅ (7 transforms)
│   │   └── impl/
│   │       ├── tseitin.ts     ✅
│   │       ├── hornsat.ts     ✅
│   │       ├── resolution.ts  ✅
│   │       ├── dpll.ts        ✅
│   │       ├── two-sat.ts     ✅
│   │       └── bracket-abstraction.ts  ✅
│   ├── views/               # View components (12 total)
│   │   ├── formula/           ✅ (4 views)
│   │   ├── cnf/               ✅ (5 views)
│   │   ├── combinator/        ✅ (3 views)
│   │   └── registry.ts        ✅
│   ├── components/
│   │   ├── flow/              ✅ (FlowCanvas, CustomNode, etc.)
│   │   ├── CodeMirrorEditor.svelte  ✅
│   │   ├── TraceScrubber.svelte     ✅
│   │   └── Hypergraph.svelte
│   └── graph/
│       ├── horn-to-graph.ts   ✅
│       └── types.ts
└── routes/
    ├── +page.svelte           ✅ (Home)
    ├── graph/+page.svelte     ✅ (Main editor)
    └── tree/+page.svelte      🔲 (Placeholder)
```

---

## Resources & References

- Tree Calculus: https://treecalcul.us/
- Barry Jay's work on tree calculus and SF-calculus
- "Lambda Calculus and Combinators" by Hindley & Seldin
- "Types and Programming Languages" by Benjamin Pierce
- Tseitin transformation: https://en.wikipedia.org/wiki/Tseytin_transformation
