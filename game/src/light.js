// EMBERVEIL — light.js: sumber cahaya, radius tiap sumber, aturan "Umbra tak bisa masuk cahaya".
import { HEART, PLAYER_LIGHT_RADIUS, POST_LIGHT_RADIUS, TORCH_BONUS_RADIUS, WARD_RADIUS } from './config.js';
import { lightRadiusFactor } from './weather.js';

// Daftar sumber cahaya aktif: {x, y, r, strength 0..1, kind}.
export function lightSources(G) {
  const f = lightRadiusFactor(G.weather.type);
  const out = [];
  const heartR = HEART.radius * (0.55 + 0.45 * (G.heart.flame / 100)) * f;
  out.push({ x: G.heart.x, y: G.heart.y, r: heartR, strength: 0.65 + 0.35 * (G.heart.flame / 100), kind: 'heart' });
  let pr = PLAYER_LIGHT_RADIUS * f;
  if (G.time < G.player.torchUntil) pr += TORCH_BONUS_RADIUS * f;
  out.push({ x: G.player.x, y: G.player.y, r: pr, strength: 1, kind: 'player' });
  for (const p of G.posts) out.push({ x: p.x, y: p.y, r: POST_LIGHT_RADIUS * f * (0.6 + 0.4 * p.flame / 100), strength: 0.9, kind: 'post' });
  return out;
}

export function isLit(G, x, y) {
  for (const s of lightSources(G)) {
    const dx = x - s.x, dy = y - s.y;
    if (dx * dx + dy * dy < s.r * s.r) return true;
  }
  return false;
}

// Jarak ke sumber cahaya terdekat (untuk AI "mengintai di tepi cahaya").
export function nearestLightDist(G, x, y) {
  let best = Infinity;
  for (const s of lightSources(G)) {
    const d = Math.hypot(x - s.x, y - s.y) - s.r;
    if (d < best) best = d;
  }
  return best;
}

// Ward Ring aktif? Umbra tak boleh masuk radius ward di sekitar Heart-Lantern.
export function wardActive(G) { return G.time < G.wardUntil; }
export function insideWard(G, x, y) {
  if (!wardActive(G)) return false;
  return Math.hypot(x - G.heart.x, y - G.heart.y) < WARD_RADIUS;
}

// Cahaya eksternal (Heart-Lantern / Lantern Post) — TIDAK termasuk lentera pemain
// sendiri. Dipakai untuk pemulihan hunger: berdiri dekat lentera menyala.
export function nearExternalLight(G, x, y) {
  for (const s of lightSources(G)) {
    if (s.kind === 'player') continue;
    const dx = x - s.x, dy = y - s.y;
    if (dx * dx + dy * dy < s.r * s.r) return true;
  }
  return false;
}
