// EMBERVEIL — resources.js: node resource: spawn, hit, harvest, respawn.
// Shard: 1 klik -> +1 (+prism). Pohon: 3 klik -> +2 Resin. Batu: 3 klik -> +2 Flint.
// Ventilasi: 2 klik -> +1 Sulfur. Beri: 1 klik -> +25 hunger (langsung dimakan).
import { CLICK_RANGE } from './config.js';
import { killEnemy } from './enemies.js';

export function nearestNode(G, wx, wy, maxDist) {
  let best = null, bd = maxDist;
  const all = [...G.world.shards, ...G.world.trees, ...G.world.rocks, ...G.world.vents, ...G.world.berries];
  for (const n of all) {
    if (!n.alive) continue;
    const d = Math.hypot(n.x - wx, n.y - wy);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

// Klik dunia pada koordinat dunia (wx, wy). Mengembalikan teks aksi atau null.
export function clickWorld(G, wx, wy, fx) {
  const p = G.player;
  if (Math.hypot(wx - p.x, wy - p.y) > CLICK_RANGE + 60) {
    // Klik di luar jangkauan: cari musuh terdekat untuk diserang, kalau tidak ada abaikan.
    return attackNearest(G, wx, wy, fx);
  }
  const node = nearestNode(G, wx, wy, 46);
  if (node) return harvest(G, node, fx);
  return attackNearest(G, wx, wy, fx);
}

function attackNearest(G, wx, wy, fx) {
  let best = null, bd = 70;
  for (const e of G.enemies) {
    const d = Math.hypot(e.x - wx, e.y - wy);
    if (d < bd) { bd = d; best = e; }
  }
  if (!best) return null;
  best.hp -= 1;
  fx.burst(G, best.x, best.y, '#FFD166', 6);
  G.audio.hit();
  if (best.hp <= 0) killEnemy(G, best, fx);
  return 'Serang!';
}

export function harvest(G, node, fx) {
  const p = G.player;
  node.shake = 0.25;
  if (node.kind === 'shard') {
    const gain = 1 + G.prism;
    G.inv.shard += gain;
    G.totalShards = (G.totalShards || 0) + gain;
    node.alive = false;
    node.respawnIn = G.weather.type === 'aurora' ? 12 : 20;
    fx.floatText(G, node.x, node.y - 20, `+${gain} Shard`, '#FFF3B0');
    fx.burst(G, node.x, node.y, '#FFD166', 8);
    G.audio.pickup();
    return `+${gain} Solar Shard`;
  }
  if (node.kind === 'berry') {
    p.hunger = Math.min(100, p.hunger + 25);
    node.alive = false;
    node.respawnIn = 45;
    fx.floatText(G, node.x, node.y - 20, '+25 Hunger', '#FF6B6B');
    G.audio.pickup();
    return '+25 Hunger';
  }
  node.hits = (node.hits || 0) + 1;
  fx.burst(G, node.x, node.y, '#F4E9CD', 4);
  G.audio.hit();
  const need = node.kind === 'vent' ? 2 : 3;
  if (node.hits < need) return `${need - node.hits} klik lagi…`;
  node.alive = false;
  node.hits = 0;
  node.respawnIn = node.kind === 'vent' ? 30 : 40;
  if (node.kind === 'tree') { G.inv.resin += 2; fx.floatText(G, node.x, node.y - 24, '+2 Resin', '#C77D3A'); return '+2 Resin'; }
  if (node.kind === 'rock') { G.inv.flint += 2; fx.floatText(G, node.x, node.y - 24, '+2 Flint', '#9CA3AF'); return '+2 Flint'; }
  G.inv.sulfur += 1; fx.floatText(G, node.x, node.y - 24, '+1 Sulfur', '#E8D44D'); return '+1 Sulfur';
}

// Respawn node yang habis; prism mempercepat respawn shard 25%.
export function updateResources(G, dt) {
  const shardRate = 1 - Math.min(0.5, G.prism * 0.125); // tiap prism -12.5% waktu (maks ~-37%)
  const all = [...G.world.shards, ...G.world.trees, ...G.world.rocks, ...G.world.vents, ...G.world.berries];
  for (const n of all) {
    if (n.shake > 0) n.shake -= dt;
    if (!n.alive && n.respawnIn > 0) {
      const rate = n.kind === 'shard' ? shardRate : 1;
      n.respawnIn -= dt * (n.kind === 'shard' ? 1 / rate : 1);
      if (n.respawnIn <= 0) { n.alive = true; n.respawnIn = 0; }
    }
  }
}

// Pagi baru: semua shard yang mati respawn (Sunreach berkilau lagi).
export function respawnMorningShards(G) {
  for (const s of G.world.shards) { s.alive = true; s.respawnIn = 0; }
}
