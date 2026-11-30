// EMBERVEIL — rng.js: mulberry32 seeded RNG + helper. Tidak ada Math.random di logika game.
// mulberry32: PRNG 32-bit kecil yang deterministik dari satu seed integer.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Stream RNG: turunan stream independen dari seed + label, supaya urutan pemakaian
// satu sistem tidak menggeser sistem lain.
export function streamRng(seed, label) {
  let h = seed >>> 0;
  for (let i = 0; i < label.length; i++) h = (Math.imul(h, 31) + label.charCodeAt(i)) >>> 0;
  return mulberry32(h ^ 0x9E3779B9);
}

export function range(rng, min, max) { return min + rng() * (max - min); }
export function int(rng, min, max) { return Math.floor(range(rng, min, max + 1)); }
export function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
export function chance(rng, p) { return rng() < p; }
