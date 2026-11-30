// EMBERVEIL — world.js: generate peta seeded: 3 zona, pohon, batu, ventilasi sulfur,
// kristal shard, semak beri, Heart-Lantern, plus bintik tanah dekoratif.
import { WORLD_W, WORLD_H, HEART } from './config.js';
import { streamRng, range, int } from './rng.js';

export function zoneAt(x, y) {
  if (y < 600) return 'sunreach';
  if (x >= 1600) return 'ashen';
  return 'hollowwood';
}
export function zoneName(z) { return z === 'sunreach' ? 'Sunreach' : z === 'ashen' ? 'Ashen Flats' : 'Hollowwood'; }

function scatter(rng, n, zone, minDist, placed) {
  const out = [];
  let guard = 0;
  while (out.length < n && guard++ < n * 40) {
    let x, y;
    if (zone === 'sunreach') { x = range(rng, 80, WORLD_W - 80); y = range(rng, 80, 560); }
    else if (zone === 'ashen') { x = range(rng, 1640, WORLD_W - 80); y = range(rng, 640, WORLD_H - 80); }
    else if (zone === 'hollowwood') { x = range(rng, 80, 1560); y = range(rng, 640, WORLD_H - 80); }
    else { x = range(rng, 80, WORLD_W - 80); y = range(rng, 80, WORLD_H - 80); }
    if (Math.hypot(x - HEART.x, y - HEART.y) < 190) continue; // lapang di sekitar Heart-Lantern
    let ok = true;
    for (const p of placed) { if (Math.hypot(x - p.x, y - p.y) < minDist) { ok = false; break; } }
    if (!ok) continue;
    const node = { x, y };
    out.push(node); placed.push(node);
  }
  return out;
}

export function generateWorld(seed) {
  const rng = streamRng(seed, 'world');
  const placed = [];
  const shards = scatter(rng, 26, 'sunreach', 70, placed).map(n => ({ ...n, kind: 'shard', alive: true, respawnIn: 0, glow: range(rng, 0.7, 1) }));
  const trees = scatter(rng, 30, 'hollowwood', 80, placed).map(n => ({ ...n, kind: 'tree', hits: 0, alive: true, shake: 0, size: range(rng, 22, 34) }));
  const rocks = scatter(rng, 24, 'ashen', 80, placed).map(n => ({ ...n, kind: 'rock', hits: 0, alive: true, shake: 0, size: range(rng, 18, 30) }));
  const vents = scatter(rng, 10, 'ashen', 110, placed).map(n => ({ ...n, kind: 'vent', hits: 0, alive: true, shake: 0, size: range(rng, 16, 24) }));
  const berries = scatter(rng, 18, 'any', 120, placed).map(n => ({ ...n, kind: 'berry', alive: true, size: range(rng, 10, 14) }));
  // Bintik tanah dekoratif (deterministik, digambar murah).
  const speckles = [];
  for (let i = 0; i < 260; i++) speckles.push({ x: range(rng, 0, WORLD_W), y: range(rng, 0, WORLD_H), r: range(rng, 2, 6), a: range(rng, 0.05, 0.16) });
  return { shards, trees, rocks, vents, berries, speckles, heart: { x: HEART.x, y: HEART.y, flame: 100 } };
}

// Posisi spawn pemain: di Sunreach, dekat kristal.
export function playerSpawn(world) {
  const s = world.shards[0];
  return { x: s ? s.x + 60 : 1200, y: s ? s.y + 40 : 500 };
}
