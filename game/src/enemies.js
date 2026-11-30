// EMBERVEIL — enemies.js: Umbra (Creeper / Lurker / Devourer) + Sun-Wisp siang.
// AI: patroli di tepi cahaya, kejar pemain di kegelapan, serang lentera.
// Aturan emas: Umbra tidak bisa masuk radius cahaya — mereka mengintai di tepinya.
import { WORLD_W, WORLD_H, ENEMY, HEART } from './config.js';
import { streamRng, range, pick } from './rng.js';
import { isLit, nearestLightDist, insideWard, lightSources } from './light.js';
import { enemySpeedFactor } from './weather.js';
import { phaseAt } from './daynight.js';

export function createEnemy(kind, x, y) {
  const base = ENEMY[kind];
  return {
    kind, x, y, hp: base.hp, maxHp: base.hp,
    speed: base.speed, touch: base.touch, lanternDmg: base.lanternDmg,
    state: 'stalk', tx: x, ty: y, retarget: 0, zig: 0, hitCd: 0, attackCd: 0,
  };
}

// Spawn malam: jumlah = 3 + 2 × nomor malam, dari tepi peta dalam kegelapan.
export function spawnNight(G) {
  const rng = streamRng(G.seed, 'night' + G.night);
  const count = 3 + 2 * G.night;
  G.nightTotal = count; G.nightKilled = 0;
  for (let i = 0; i < count; i++) {
    const kind = G.night >= 3 && i % 4 === 3 ? 'devourer' : (rng() < 0.45 ? 'lurker' : 'creeper');
    // Tepi peta acak; fog membiarkan spawn lebih dekat ke pemain.
    const edge = Math.floor(rng() * 4);
    let x, y;
    if (edge === 0) { x = range(rng, 0, WORLD_W); y = 40; }
    else if (edge === 1) { x = range(rng, 0, WORLD_W); y = WORLD_H - 40; }
    else if (edge === 2) { x = 40; y = range(rng, 0, WORLD_H); }
    else { x = WORLD_W - 40; y = range(rng, 0, WORLD_H); }
    if (G.weather.type === 'fog') { // spawn lebih dekat
      x = G.player.x + range(rng, -500, 500); y = G.player.y + range(rng, -400, 400);
      x = Math.max(40, Math.min(WORLD_W - 40, x)); y = Math.max(40, Math.min(WORLD_H - 40, y));
    }
    G.enemies.push(createEnemy(kind, x, y));
  }
  G.msg = { text: `Malam ${G.night} — ${count} Umbra datang!`, until: G.time + 3 };
}

export function spawnWisps(G) {
  const rng = streamRng(G.seed, 'wisp' + G.day);
  G.wisps = [];
  for (let i = 0; i < 3; i++) {
    G.wisps.push({ x: range(rng, 300, WORLD_W - 300), y: range(rng, 120, 500), vx: 0, vy: 0, flee: 0, t: range(rng, 0, 6) });
  }
}

export function killEnemy(G, e, fx) {
  G.enemies = G.enemies.filter((o) => o !== e);
  G.nightKilled++;
  G.kills++;
  fx.burst(G, e.x, e.y, '#B14EFF', 10);
  fx.floatText(G, e.x, e.y - 18, 'Umbra musnah', '#B14EFF');
  G.audio.die();
}

export function updateEnemies(G, dt, fx) {
  const p = G.player;
  const speedF = enemySpeedFactor(G.weather.type);
  const phase = phaseAt(G.dayTime);
  for (const e of [...G.enemies]) {
    if (e.hitCd > 0) e.hitCd -= dt;
    if (e.attackCd > 0) e.attackCd -= dt;
    e.retarget -= dt;
    // Target: Devourer -> Heart-Lantern; Creeper -> lentera terdekat / pemain; Lurker -> pemain.
    let tx, ty;
    if (e.kind === 'devourer') { tx = G.heart.x; ty = G.heart.y; }
    else if (e.kind === 'lurker') { tx = p.x; ty = p.y; }
    else {
      // Creeper: pemain kalau dekat, kalau tidak lentera terdekat (post / heart).
      const dp = Math.hypot(p.x - e.x, p.y - e.y);
      if (dp < 260) { tx = p.x; ty = p.y; }
      else {
        let best = G.heart, bd = Math.hypot(G.heart.x - e.x, G.heart.y - e.y);
        for (const post of G.posts) {
          const d = Math.hypot(post.x - e.x, post.y - e.y);
          if (d < bd) { bd = d; best = post; }
        }
        tx = best.x; ty = best.y; e.targetPost = best === G.heart ? null : best;
      }
    }
    // Lurker zigzag.
    let dx = tx - e.x, dy = ty - e.y;
    const dist = Math.hypot(dx, dy) || 1;
    dx /= dist; dy /= dist;
    if (e.kind === 'lurker') {
      e.zig += dt * 6;
      const perp = Math.sin(e.zig) * 0.7;
      const px = -dy * perp, py = dx * perp;
      dx += px; dy += py;
      const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
    }
    // Aturan emas: jangan masuk cahaya. Kalau langkah berikut masuk cahaya, berhenti di tepi.
    const step = e.speed * speedF * dt;
    const nx = e.x + dx * step, ny = e.y + dy * step;
    const inLight = isLit(G, nx, ny);
    const inWard = insideWard(G, nx, ny);
    if (inWard) {
      // Ward Ring: Umbra terpental, tidak bisa masuk sama sekali.
      e.x -= dx * step * 2; e.y -= dy * step * 2;
    } else if (inLight) {
      // Di tepi cahaya: mundur menjauhi sumber cahaya (mengintai di tepi),
      // cahaya terang melukai Umbra sangat pelan.
      e.hp -= dt * 0.08;
      if (e.hp <= 0) { killEnemy(G, e, fx); continue; }
      let bx = 0, by = 0, bd = Infinity;
      for (const s of lightSources(G)) {
        const d = Math.hypot(e.x - s.x, e.y - s.y);
        if (d < bd) { bd = d; bx = s.x; by = s.y; }
      }
      const ax = (e.x - bx) / (bd || 1), ay = (e.y - by) / (bd || 1);
      e.x = Math.max(20, Math.min(WORLD_W - 20, e.x + ax * step * 0.8));
      e.y = Math.max(20, Math.min(WORLD_H - 20, e.y + ay * step * 0.8));
    } else {
      e.x = Math.max(20, Math.min(WORLD_W - 20, nx));
      e.y = Math.max(20, Math.min(WORLD_H - 20, ny));
    }
    // Serang pemain saat bersentuhan.
    const dp2 = Math.hypot(p.x - e.x, p.y - e.y);
    if (dp2 < 30 && e.hitCd <= 0) {
      p.health = Math.max(0, p.health - e.touch);
      e.hitCd = 1.0;
      fx.burst(G, p.x, p.y, '#FF3B3B', 6);
      G.audio.hit();
    }
    // Serang lentera saat bersentuhan dengan Heart-Lantern / post.
    const dh = Math.hypot(G.heart.x - e.x, G.heart.y - e.y);
    if (dh < 70 && e.attackCd <= 0 && e.lanternDmg > 0) {
      G.heart.flame = Math.max(0, G.heart.flame - e.lanternDmg);
      e.attackCd = 1.2;
      fx.floatText(G, G.heart.x, G.heart.y - 60, `-${e.lanternDmg.toFixed(0)} nyala`, '#FF9E00');
    }
    if (e.targetPost && e.attackCd <= 0) {
      const dpp = Math.hypot(e.targetPost.x - e.x, e.targetPost.y - e.y);
      if (dpp < 40) {
        e.targetPost.flame = Math.max(0, e.targetPost.flame - e.lanternDmg);
        e.attackCd = 1.2;
        if (e.targetPost.flame <= 0) G.posts = G.posts.filter((q) => q !== e.targetPost);
      }
    }
  }
  // Siang: musuh malam yang tersisa terbakar matahari dan pergi.
  if (phase === 'day') {
    for (const e of [...G.enemies]) { e.hp -= dt * 0.5; if (e.hp <= 0) killEnemy(G, e, fx); }
  }
  updateWisps(G, dt);
}

// Sun-Wisp: bola emas siang; kalau pemain mendekat, curi 1 shard lalu kabur.
function updateWisps(G, dt) {
  const p = G.player;
  for (const w of G.wisps) {
    w.t += dt;
    const d = Math.hypot(p.x - w.x, p.y - w.y);
    if (w.flee > 0) {
      w.flee -= dt;
      const dx = (w.x - p.x) / (d || 1), dy = (w.y - p.y) / (d || 1);
      w.x += dx * 220 * dt; w.y += dy * 220 * dt;
    } else if (d < 70) {
      if (G.inv.shard > 0) {
        G.inv.shard -= 1;
        G.msg = { text: 'Sun-Wisp mencuri 1 Solar Shard!', until: G.time + 2.5 };
        G.audio.hit();
      }
      w.flee = 2.5;
    } else {
      w.x += Math.sin(w.t * 0.8) * 30 * dt;
      w.y += Math.cos(w.t * 0.6) * 24 * dt;
    }
    w.x = Math.max(30, Math.min(WORLD_W - 30, w.x));
    w.y = Math.max(30, Math.min(WORLD_H - 30, w.y));
  }
}
