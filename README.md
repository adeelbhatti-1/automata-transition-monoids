# Automata and Transition Monoids

An executable example of DFA accessibility, minimization, and transition monoids
from a Formal Languages and Automata course.

Run with Node.js 18 or newer:

    node automata.mjs

The example recognizes words over a and b ending in a. It starts with four
states. Minimization removes one unreachable state and merges two equivalent
accepting states. The resulting two-state machine has three transformations.

Each monoid element is a full state-to-state map induced by a word. The table
entry in row i and column j applies the row word first and the column word
second. The empty word is the identity. On the minimal DFA, these
transformations give the syntactic monoid of the language.

The demo verifies language acceptance on 127 words, table entries against word
concatenation, identity, and associativity. Exhaustive word testing here is a
bounded check. The minimization algorithm relies on reachable-state restriction
and stable partition refinement for its general correctness.

The implementation accepts complete deterministic automata. Explicit monoid
enumeration is intended for small examples because the number of transformations
can grow rapidly.
