// The Last Light — seeded randomness.
// random.js: one tiny generator, so the stars, the sea and the lamp flicker
// are the same for every player and every screenshot at a given seed.
export function createRandom(seed) {
  let a = seed >>> 0;
  return {
    // A float in [0, 1).
    next() {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    },
    // An integer in [min, max).
    int(min, max) {
      return min + Math.floor(this.next() * (max - min));
    },
    // Pick one element of an array.
    pick(list) {
      return list[Math.floor(this.next() * list.length)];
    },
  };
}
