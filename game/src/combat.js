// EMBERVEIL — combat.js: hit detection klik, Light Burst, damage ke pemain/lentera/musuh.
import { BURST_RADIUS, BURST_COST_SHARD, BURST_COOLDOWN } from './config.js';
import { killEnemy } from './enemies.js';

export function tryLightBurst(G, fx) {
  const p = G.player;
  if (p.burstCd > 0) return 'Burst masih cooldown…';
  if (G.inv.shard < BURST_COST_SHARD) { G.audio.fail(); return 'Butuh 1 Solar Shard!'; }
  G.inv.shard -= BURST_COST_SHARD;
  p.burstCd = BURST_COOLDOWN;
  p.burstFx = 0.6;
  let killed = 0;
  for (const e of [...G.enemies]) {
    const d = Math.hypot(e.x - p.x, e.y - p.y);
    if (d < BURST_RADIUS) {
      e.hp -= 1;
      if (e.hp <= 0) { killEnemy(G, e, fx); killed++; }
    }
  }
  // Wisp ikut terusir.
  for (const w of G.wisps) {
    if (Math.hypot(w.x - p.x, w.y - p.y) < BURST_RADIUS) w.flee = 2;
  }
  fx.ring(G, p.x, p.y, BURST_RADIUS);
  fx.burst(G, p.x, p.y, '#FFD166', 16);
  G.audio.burst();
  return killed > 0 ? `Light Burst! ${killed} Umbra musnah` : 'Light Burst!';
}

export function damageHeart(G, amount) {
  G.heart.flame = Math.max(0, G.heart.flame - amount);
}
