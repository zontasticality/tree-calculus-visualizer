# Tree Calculus Visualizer - Rough Plan

## Goal

Investigate logic and the tree calculus by building up a library of various language ASTs, parsers, reducers, type checkers, etc. to be shared by a variety of different visualizations of regular logical concepts (Hilbert systems, Tseitin transformations) with the goal of building up from these foundations to understand the tree calculus and its type system.

---

## Phase 1: Foundations - Propositional Logic

### 1.1 Core AST Library
- [ ] Define propositional logic AST (variables, negation, conjunction, disjunction, implication)
- [ ] Parser for propositional formulas (text → AST)
- [ ] Pretty printer (AST → text)
- [ ] Basic tree visualization component

### 1.2 Truth Tables & Semantics
- [ ] Truth table generator
- [ ] Formula evaluator
- [ ] Tautology/satisfiability checker

### 1.3 Hilbert-Style Proof System
- [ ] Axiom schemas (e.g., P → (Q → P), etc.)
- [ ] Modus ponens rule
- [ ] Proof tree data structure
- [ ] Interactive proof builder UI
- [ ] Proof verifier

### 1.4 Tseitin Transformation
- [ ] CNF conversion via Tseitin encoding
- [ ] Visualization of the transformation process
- [ ] Equisatisfiability demonstration

---

## Phase 2: First-Order Logic

### 2.1 Extended AST
- [ ] Terms (variables, constants, function applications)
- [ ] Quantifiers (∀, ∃)
- [ ] Predicates and relations
- [ ] Parser extension

### 2.2 Semantics
- [ ] Structure/interpretation definitions
- [ ] Variable assignment
- [ ] Formula evaluation under interpretations

### 2.3 Proof Systems
- [ ] Natural deduction rules for quantifiers
- [ ] Unification algorithm
- [ ] Substitution handling

---

## Phase 3: Lambda Calculus

### 3.1 Untyped Lambda Calculus
- [ ] Lambda term AST
- [ ] Parser for lambda expressions
- [ ] Alpha equivalence
- [ ] Substitution (capture-avoiding)
- [ ] Beta reduction (step-by-step visualization)
- [ ] Reduction strategies (normal order, applicative order)

### 3.2 Simply Typed Lambda Calculus (STLC)
- [ ] Type AST (base types, arrow types)
- [ ] Type annotations
- [ ] Type inference (Hindley-Milner style)
- [ ] Type checking

### 3.3 Church Encodings
- [ ] Booleans
- [ ] Natural numbers (Church numerals)
- [ ] Pairs and lists
- [ ] Visualization of encodings

---

## Phase 4: Combinatory Logic

### 4.1 SKI Combinators
- [ ] Combinator AST (S, K, I, application)
- [ ] Reduction rules
- [ ] Step-by-step reducer with visualization

### 4.2 Lambda to SKI Translation
- [ ] Bracket abstraction algorithm
- [ ] Translation visualizer
- [ ] Comparison of term sizes

### 4.3 Connection to Tree Calculus
- [ ] Understanding combinators as tree operations
- [ ] Bridging concepts

---

## Phase 5: Tree Calculus

### 5.1 Core Tree Calculus
- [ ] Tree AST (leaf, stem, fork - or equivalent primitives)
- [ ] Parser for tree expressions
- [ ] Reduction rules
- [ ] Step-by-step reducer with tree visualization

### 5.2 Encodings in Tree Calculus
- [ ] Booleans
- [ ] Natural numbers
- [ ] Lambda terms (if applicable)
- [ ] Combinators as trees

### 5.3 Type System
- [ ] Study and implement the tree calculus type system
- [ ] Type checker
- [ ] Type inference (if decidable)
- [ ] Visualization of types as trees

### 5.4 Advanced Topics
- [ ] Self-interpretation
- [ ] Universality proofs
- [ ] Comparison with other models of computation

---

## Shared Infrastructure

### Visualization Components
- [ ] Generic tree renderer (SVG/Canvas)
- [ ] Step-by-step reduction animator
- [ ] Side-by-side comparison view
- [ ] Interactive node selection and highlighting

### UI Components
- [ ] Code editor with syntax highlighting
- [ ] Split pane layouts
- [ ] Theme support (light/dark)
- [ ] Export/import of expressions

### Core Utilities
- [ ] Generic AST traversal utilities
- [ ] Pretty printing framework
- [ ] Parser combinator library (or use existing)
- [ ] Reduction strategy framework

---

## Architecture Notes

```
src/
├── lib/
│   ├── ast/              # AST definitions for each calculus
│   │   ├── propositional.ts
│   │   ├── fol.ts
│   │   ├── lambda.ts
│   │   ├── ski.ts
│   │   └── tree.ts
│   ├── parser/           # Parsers
│   ├── reducer/          # Reduction engines
│   ├── typechecker/      # Type systems
│   ├── transform/        # Translations between calculi
│   └── utils/            # Shared utilities
├── components/
│   ├── visualization/    # Tree renderers, animators
│   ├── editor/           # Code input components
│   └── ui/               # Generic UI components
└── routes/
    ├── propositional/    # Propositional logic playground
    ├── lambda/           # Lambda calculus playground
    ├── ski/              # Combinatory logic playground
    └── tree/             # Tree calculus playground
```

---

## Resources & References

- Tree Calculus: https://treecalcul.us/
- Barry Jay's work on tree calculus and SF-calculus
- "Lambda Calculus and Combinators" by Hindley & Seldin
- "Types and Programming Languages" by Benjamin Pierce
- Tseitin transformation: https://en.wikipedia.org/wiki/Tseytin_transformation

---

## Next Steps

1. Set up the Svelte project structure
2. Implement propositional logic AST and parser
3. Build basic tree visualization component
4. Create first interactive demo: truth tables
