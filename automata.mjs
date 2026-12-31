import assert from "node:assert/strict";

export class DFA {
  constructor(alphabet, transitions, start, accepting) {
    const size = transitions.length;
    const stateExists = (state) => Number.isInteger(state) && state >= 0 && state < size;
    if (new Set(alphabet).size !== alphabet.length ||
        !stateExists(start) || !accepting.every(stateExists) ||
        transitions.some(row => row.length !== alphabet.length || !row.every(stateExists))) {
      throw new Error("Expected a complete DFA with distinct alphabet symbols and valid state indices.");
    }
    this.alphabet = [...alphabet];
    this.transitions = transitions.map(row => [...row]);
    this.start = start;
    this.accepting = new Set(accepting);
  }

  run(word) {
    let state = this.start;
    for (const symbol of word) {
      const column = this.alphabet.indexOf(symbol);
      if (column < 0) throw new Error("Unknown symbol: " + symbol);
      state = this.transitions[state][column];
    }
    return this.accepting.has(state);
  }

  minimize() {
    const reachable = [this.start];
    const seen = new Set(reachable);
    for (const state of reachable) {
      for (const target of this.transitions[state]) {
        if (seen.has(target)) continue;
        seen.add(target);
        reachable.push(target);
      }
    }
    let blocks = [
      reachable.filter(state => this.accepting.has(state)),
      reachable.filter(state => !this.accepting.has(state)),
    ].filter(block => block.length > 0);
    const blockIndices = () => new Map(
      blocks.flatMap((block, index) => block.map(state => [state, index]))
    );
    while (true) {
      const indices = blockIndices();
      const refined = blocks.flatMap(block => {
        const groups = new Map();
        for (const state of block) {
          const signature = this.transitions[state].map(target => indices.get(target)).join(",");
          if (!groups.has(signature)) groups.set(signature, []);
          groups.get(signature).push(state);
        }
        return [...groups.values()];
      });
      if (refined.length === blocks.length) break;
      blocks = refined;
    }
    const indices = blockIndices();
    return new DFA(this.alphabet,
      blocks.map(([state]) => this.transitions[state].map(target => indices.get(target))),
      indices.get(this.start),
      blocks.flatMap(([state], index) => this.accepting.has(state) ? [index] : []));
  }

  transitionMonoid(limit = 256) {
    const identity = this.transitions.map((_, state) => state);
    const elements = [{ map: identity, word: [] }];
    const indices = new Map([[identity.join(","), 0]]);
    for (const { map, word } of elements) {
      for (const [column, symbol] of this.alphabet.entries()) {
        const next = map.map(state => this.transitions[state][column]);
        const key = next.join(",");
        if (indices.has(key)) continue;
        if (elements.length >= limit) throw new Error("Transition monoid exceeded the enumeration limit.");
        indices.set(key, elements.length);
        elements.push({ map: next, word: [...word, symbol] });
      }
    }
    const table = elements.map(left => elements.map(right =>
      indices.get(left.map.map(state => right.map[state]).join(","))
    ));
    return { elements, table };
  }
}

export function demo() {
  // A reachable duplicate accepting state and one unreachable state.
  const dfa = new DFA(["a", "b"], [[1, 0], [3, 0], [2, 2], [3, 0]], 0, [1, 3]);
  const minimal = dfa.minimize();
  const { elements, table } = minimal.transitionMonoid();
  assert.equal(minimal.transitions.length, 2);
  assert.equal(elements.length, 3);
  let words = [""];
  for (let length = 1; length <= 6; length++) {
    words = words.concat(words.filter(word => word.length === length - 1)
      .flatMap(word => ["a", "b"].map(symbol => word + symbol)));
  }
  for (const word of words) {
    assert.equal(dfa.run(word), word.endsWith("a"));
    assert.equal(minimal.run(word), dfa.run(word));
  }
  for (const [i] of elements.entries()) {
    assert.equal(table[0][i], i);
    assert.equal(table[i][0], i);
    for (const [j] of elements.entries()) {
      const word = [...elements[i].word, ...elements[j].word];
      const product = minimal.transitions.map((_, state) =>
        word.reduce((current, symbol) =>
          minimal.transitions[current][minimal.alphabet.indexOf(symbol)], state));
      assert.deepEqual(elements[table[i][j]].map, product);
      for (const [k] of elements.entries()) {
        assert.equal(table[table[i][j]][k], table[i][table[j][k]]);
      }
    }
  }
  console.log("Verified all " + words.length + " words of length up to six.");
  console.table(elements.map(({ map, word }, id) => ({ id, word: word.join("") || "epsilon", map })));
  console.table(table);
}

demo();
