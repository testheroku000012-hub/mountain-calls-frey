// Seeded randomness and the mountain's syllables.
// Every run of When the Mountain Calls is set by one seed: the pass, the
// quest, and every beast's true name all fall out of it, so a seed can be
// replayed and compared turn for turn.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  const next = () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >> 17;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
  return {
    next,
    int: (n) => Math.floor(next() * n),
    range: (lo, hi) => lo + Math.floor(next() * (hi - lo + 1)),
    pick: (arr) => arr[Math.floor(next() * arr.length)],
    chance: (p) => next() < p,
    shuffle: (arr) => {
      const a = [...arr];
      for (let i = a.length - 1; i > 0; i--) {
        const j = Math.floor(next() * (i + 1));
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
  };
}

// The syllables the mountain answers to. A true name is two or three of
// these, spoken in order; a wrong one is still a word the mountain hears.
export const SYLLABLES = [
  'VEL', 'KA', 'THU', 'MOR', 'AN', 'SEI', 'RU', 'HAL', 'OR', 'IN',
  'TA', 'WE', 'SKA', 'UL', 'BRIN', 'AE', 'NOR', 'KI', 'SHA', 'LO',
  'ER', 'VA', 'OST', 'ME', 'RA', 'THIN', 'AU', 'GEI', 'SOL', 'YN',
];

export function trueName(rng, length) {
  const name = [];
  while (name.length < length) {
    const s = rng.pick(SYLLABLES);
    if (!name.includes(s)) name.push(s);
  }
  return name;
}

// The choices offered for the next syllable of a name: the true one and
// two decoys, in an order the seed decides. Listening, or a cairn, can
// strike a decoy out; nothing ever strikes the true one.
export function callChoices(rng, name, spoken) {
  const truth = name[spoken];
  const decoys = [];
  while (decoys.length < 2) {
    const s = rng.pick(SYLLABLES);
    if (s !== truth && !name.includes(s) && !decoys.includes(s)) decoys.push(s);
  }
  return rng.shuffle([truth, ...decoys]);
}
