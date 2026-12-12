// Deterministic seeded randomness: the same garden seed always grows the
// same maze, so screenshot staging and best times stay comparable.

export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    state >>>= 0;
    return state / 4294967296;
  };
}

export function rngInt(rng, bound) {
  return Math.floor(rng() * bound);
}

export function shuffle(rng, list) {
  for (let i = list.length - 1; i > 0; i -= 1) {
    const j = rngInt(rng, i + 1);
    const held = list[i];
    list[i] = list[j];
    list[j] = held;
  }
  return list;
}

// Stable 0..1 hash of a cell coordinate, for decorative speckles and flowers
// that must not move between frames.
export function cellHash(x, y, salt) {
  let h = (x * 374761393 + y * 668265263 + salt * 2246822519) >>> 0;
  h = (h ^ (h >> 13)) >>> 0;
  h = Math.imul(h, 1274126177) >>> 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967296;
}
