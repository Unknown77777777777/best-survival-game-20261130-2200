// EMBERVEIL — renderer.js: orkestrasi draw: langit -> dunia -> entity -> cahaya -> cuaca -> HUD.
// Culling: hanya gambar yang masuk viewport. Tanpa ctx.shadowBlur (pakai radial gradient manual).
import { VIEW_W, VIEW_H, WORLD_W, WORLD_H, PALETTE, HEART } from './config.js';
import { skyColors, darkness, phaseAt } from './daynight.js';
import { lightSources } from './light.js';
import { shardGlowFactor } from './weather.js';
import { drawHUD, drawMenu, drawGameOver, drawPaused } from './hud.js';
import { zoneName } from './world.js';

let darkCanvas = null, darkCtx = null;
let skyCache = { key: '', grad: null };

function skyGradient(ctx, dayTime) {
  const key = `${Math.floor(dayTime / 2)}`;
  if (skyCache.key === key && skyCache.grad) return skyCache.grad;
  const c = skyColors(dayTime);
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, c.top); g.addColorStop(1, c.bottom);
  skyCache = { key, grad: g };
  return g;
}

function radial(ctx, x, y, r, c0, c1) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, c0); g.addColorStop(1, c1);
  return g;
}

function inView(G, x, y, m = 80) {
  return x > G.cam.x - m && x < G.cam.x + VIEW_W / G.cam.zoom + m && y > G.cam.y - m && y < G.cam.y + VIEW_H / G.cam.zoom + m;
}

function drawGround(ctx, G) {
  // Tiga zona dalam satu peta.
  ctx.fillStyle = PALETTE.sunreach; ctx.fillRect(0, 0, WORLD_W, 600);
  ctx.fillStyle = PALETTE.hollowwood; ctx.fillRect(0, 600, 1600, WORLD_H - 600);
  ctx.fillStyle = PALETTE.ashen; ctx.fillRect(1600, 600, WORLD_W - 1600, WORLD_H - 600);
  // Batas zona tipis.
  ctx.strokeStyle = 'rgba(26,11,46,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, 600); ctx.lineTo(WORLD_W, 600); ctx.moveTo(1600, 600); ctx.lineTo(1600, WORLD_H); ctx.stroke();
  // Bintik tanah.
  for (const s of G.world.speckles) {
    if (!inView(G, s.x, s.y, 10)) continue;
    ctx.fillStyle = `rgba(26,11,46,${s.a})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  }
  // Label zona (samar, di tanah).
  ctx.fillStyle = 'rgba(26,11,46,0.28)';
  ctx.font = 'bold 26px monospace'; ctx.textAlign = 'center';
  ctx.fillText('SUNREACH', 1200, 120);
  ctx.fillText('HOLLOWWOOD', 700, 1700);
  ctx.fillText('ASHEN FLATS', 2000, 1700);
  ctx.textAlign = 'left';
}

function drawNode(ctx, G, n) {
  const shakeX = n.shake > 0 ? Math.sin(G.time * 40) * 3 : 0;
  const x = n.x + shakeX, y = n.y;
  if (n.kind === 'shard') {
    const pulse = 0.75 + 0.25 * Math.sin(G.time * 3 + n.glow * 6);
    const gf = shardGlowFactor(G.weather.type);
    ctx.fillStyle = radial(ctx, x, y, 34 * gf, `rgba(255,209,102,${0.5 * pulse * gf})`, 'rgba(255,209,102,0)');
    ctx.beginPath(); ctx.arc(x, y, 34 * gf, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.shardCore;
    ctx.beginPath(); ctx.moveTo(x, y - 14); ctx.lineTo(x + 9, y); ctx.lineTo(x, y + 14); ctx.lineTo(x - 9, y); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.lightCore;
    ctx.beginPath(); ctx.arc(x, y, 3.5, 0, Math.PI * 2); ctx.fill();
  } else if (n.kind === 'tree') {
    ctx.fillStyle = '#5A3A22'; ctx.fillRect(x - 4, y - 4, 8, 16);
    ctx.fillStyle = '#2C4A2C';
    ctx.beginPath(); ctx.moveTo(x, y - n.size - 8); ctx.lineTo(x + n.size * 0.7, y - 2); ctx.lineTo(x - n.size * 0.7, y - 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#3B5D3B';
    ctx.beginPath(); ctx.moveTo(x, y - n.size - 2); ctx.lineTo(x + n.size * 0.5, y - 2); ctx.lineTo(x - n.size * 0.5, y - 2); ctx.closePath(); ctx.fill();
    if (n.hits > 0) { ctx.fillStyle = '#F4E9CD'; ctx.font = 'bold 11px monospace'; ctx.fillText(`${n.hits}/3`, x - 8, y - n.size - 14); }
  } else if (n.kind === 'rock') {
    ctx.fillStyle = PALETTE.flint;
    ctx.beginPath(); ctx.moveTo(x - n.size, y + 8); ctx.lineTo(x - n.size * 0.5, y - n.size * 0.6); ctx.lineTo(x + n.size * 0.4, y - n.size * 0.7); ctx.lineTo(x + n.size, y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#8A919C';
    ctx.beginPath(); ctx.moveTo(x - n.size * 0.5, y - n.size * 0.6); ctx.lineTo(x, y - n.size * 0.3); ctx.lineTo(x - n.size * 0.2, y + 4); ctx.closePath(); ctx.fill();
    if (n.hits > 0) { ctx.fillStyle = '#F4E9CD'; ctx.font = 'bold 11px monospace'; ctx.fillText(`${n.hits}/3`, x - 8, y - n.size - 8); }
  } else if (n.kind === 'vent') {
    ctx.fillStyle = '#C9A227';
    ctx.beginPath(); ctx.ellipse(x, y + 4, n.size, n.size * 0.5, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = 'rgba(232,212,77,0.5)';
    for (let i = 0; i < 3; i++) {
      const oy = y - 6 - ((G.time * 12 + i * 9) % 26);
      ctx.beginPath(); ctx.arc(x - 8 + i * 8, oy, 4, 0, Math.PI * 2); ctx.fill();
    }
    if (n.hits > 0) { ctx.fillStyle = '#F4E9CD'; ctx.font = 'bold 11px monospace'; ctx.fillText(`${n.hits}/2`, x - 8, y - 24); }
  } else if (n.kind === 'berry') {
    ctx.fillStyle = '#2C4A2C';
    ctx.beginPath(); ctx.arc(x, y, n.size, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FF4B4B';
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + 0.5;
      ctx.beginPath(); ctx.arc(x + Math.cos(a) * n.size * 0.55, y + Math.sin(a) * n.size * 0.55, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawHeart(ctx, G) {
  const h = G.heart, f = h.flame / 100;
  const glowR = 90 + 60 * f;
  ctx.fillStyle = radial(ctx, h.x, h.y - 30, glowR * 1.6, `rgba(255,209,102,${0.35 + 0.35 * f})`, 'rgba(255,209,102,0)');
  ctx.beginPath(); ctx.arc(h.x, h.y - 30, glowR * 1.6, 0, Math.PI * 2); ctx.fill();
  // Tiang + lentera raksasa.
  ctx.fillStyle = '#3A2A4A'; ctx.fillRect(h.x - 8, h.y - 10, 16, 60);
  ctx.fillStyle = '#1A0B2E';
  ctx.beginPath(); ctx.roundRect(h.x - 34, h.y - 78, 68, 76, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.hudGold; ctx.lineWidth = 2.5; ctx.stroke();
  const flameH = 12 + 44 * f;
  ctx.fillStyle = '#FF9E00';
  ctx.beginPath();
  ctx.moveTo(h.x, h.y - 70 + (56 - flameH));
  ctx.quadraticCurveTo(h.x + 16, h.y - 40, h.x + 8, h.y - 8);
  ctx.quadraticCurveTo(h.x, h.y - 2, h.x - 8, h.y - 8);
  ctx.quadraticCurveTo(h.x - 16, h.y - 40, h.x, h.y - 70 + (56 - flameH));
  ctx.fill();
  ctx.fillStyle = '#FFE9A8';
  ctx.beginPath(); ctx.arc(h.x, h.y - 26, 7 * f + 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#F4E9CD'; ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
  ctx.fillText('HEART-LANTERN', h.x, h.y + 82);
  ctx.textAlign = 'left';
}

function drawPost(ctx, G, post) {
  const f = post.flame / 100;
  ctx.fillStyle = radial(ctx, post.x, post.y - 16, 60, `rgba(255,209,102,${0.3 * f})`, 'rgba(255,209,102,0)');
  ctx.beginPath(); ctx.arc(post.x, post.y - 16, 60, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#3A2A4A'; ctx.fillRect(post.x - 3, post.y - 6, 6, 26);
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.roundRect(post.x - 9, post.y - 26, 18, 22, 4); ctx.fill();
  ctx.fillStyle = '#FFF3B0';
  ctx.beginPath(); ctx.arc(post.x, post.y - 15, 4, 0, Math.PI * 2); ctx.fill();
}

function drawEnemy(ctx, G, e) {
  const bob = Math.sin(G.time * 6 + e.x) * 2;
  if (e.kind === 'creeper') {
    ctx.fillStyle = PALETTE.umbra;
    ctx.beginPath(); ctx.ellipse(e.x, e.y + bob, 20, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = PALETTE.eyeRed;
    ctx.beginPath(); ctx.arc(e.x + 10, e.y - 2 + bob, 4, 0, Math.PI * 2); ctx.fill();
  } else if (e.kind === 'lurker') {
    ctx.fillStyle = PALETTE.umbra;
    ctx.beginPath(); ctx.moveTo(e.x, e.y - 30 + bob); ctx.lineTo(e.x + 9, e.y + 8); ctx.lineTo(e.x - 9, e.y + 8); ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.eyeYellow;
    ctx.beginPath(); ctx.arc(e.x - 3.5, e.y - 12 + bob, 2.6, 0, Math.PI * 2); ctx.arc(e.x + 3.5, e.y - 12 + bob, 2.6, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = PALETTE.umbra;
    ctx.beginPath(); ctx.arc(e.x, e.y + bob, 30, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      ctx.moveTo(e.x + Math.cos(a) * 26, e.y + Math.sin(a) * 26 + bob);
      ctx.lineTo(e.x + Math.cos(a) * 36, e.y + Math.sin(a) * 36 + bob);
    }
    ctx.strokeStyle = PALETTE.umbra; ctx.lineWidth = 5; ctx.stroke();
    ctx.fillStyle = PALETTE.eyePurple;
    for (let i = 0; i < 4; i++) {
      const a = -0.6 + i * 0.4;
      ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * 12, e.y + Math.sin(a) * 12 - 4 + bob, 3.4, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Bar HP kecil untuk Devourer.
  if (e.kind === 'devourer' && e.hp < e.maxHp) {
    ctx.fillStyle = '#3A2A4A'; ctx.fillRect(e.x - 20, e.y - 44, 40, 5);
    ctx.fillStyle = '#B14EFF'; ctx.fillRect(e.x - 20, e.y - 44, 40 * (e.hp / e.maxHp), 5);
  }
}

function drawPlayer(ctx, G) {
  const p = G.player;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(G.time * 2) * 1;
  // Jubah.
  ctx.fillStyle = '#2E3A67';
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 20 + bob); ctx.lineTo(p.x + 13, p.y + 10); ctx.lineTo(p.x - 13, p.y + 10); ctx.closePath(); ctx.fill();
  // Badan + tudung.
  ctx.fillStyle = '#4A3A7A';
  ctx.beginPath(); ctx.arc(p.x, p.y - 4 + bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2E3A67';
  ctx.beginPath(); ctx.moveTo(p.x, p.y - 24 + bob); ctx.lineTo(p.x + 8, p.y - 8 + bob); ctx.lineTo(p.x - 8, p.y - 8 + bob); ctx.closePath(); ctx.fill();
  // Lentera kecil di tangan (arah hadap).
  const lx = p.x + p.faceX * 16, ly = p.y + 2 + bob;
  ctx.fillStyle = '#FFD166';
  ctx.beginPath(); ctx.arc(lx, ly, 5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#FFF3B0';
  ctx.beginPath(); ctx.arc(lx, ly, 2.4, 0, Math.PI * 2); ctx.fill();
  // Cincin burst saat aktif.
  if (p.burstFx > 0) {
    ctx.strokeStyle = `rgba(255,209,102,${p.burstFx})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(p.x, p.y, 160 * (1 - p.burstFx * 0.4), 0, Math.PI * 2); ctx.stroke();
  }
}

function drawDarkness(ctx, G) {
  if (!darkCanvas) { darkCanvas = document.createElement('canvas'); darkCanvas.width = VIEW_W; darkCanvas.height = VIEW_H; darkCtx = darkCanvas.getContext('2d'); }
  const d = darkness(G.dayTime, G.weather.type);
  const dc = darkCtx;
  dc.clearRect(0, 0, VIEW_W, VIEW_H);
  dc.globalCompositeOperation = 'source-over';
  dc.fillStyle = `rgba(6,9,26,${d})`;
  dc.fillRect(0, 0, VIEW_W, VIEW_H);
  // Lubangi kegelapan di tiap sumber cahaya.
  dc.globalCompositeOperation = 'destination-out';
  for (const s of lightSources(G)) {
    const sx = (s.x - G.cam.x) * G.cam.zoom, sy = (s.y - G.cam.y) * G.cam.zoom;
    const r = s.r * G.cam.zoom;
    const g = dc.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${0.96 * s.strength})`);
    g.addColorStop(0.7, `rgba(0,0,0,${0.55 * s.strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    dc.fillStyle = g;
    dc.beginPath(); dc.arc(sx, sy, r, 0, Math.PI * 2); dc.fill();
  }
  ctx.drawImage(darkCanvas, 0, 0);
  // Glow 'lighter' di atas kegelapan.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of lightSources(G)) {
    const sx = (s.x - G.cam.x) * G.cam.zoom, sy = (s.y - G.cam.y) * G.cam.zoom;
    const r = s.r * G.cam.zoom;
    ctx.fillStyle = radial(ctx, sx, sy, r, 'rgba(255,190,80,0.20)', 'rgba(255,190,80,0)');
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawWeatherOverlay(ctx, G) {
  const t = G.weather.type;
  if (t === 'dust') { ctx.fillStyle = 'rgba(200,155,90,0.13)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  else if (t === 'fog') { ctx.fillStyle = 'rgba(180,190,200,0.10)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  else if (t === 'ash') { ctx.fillStyle = 'rgba(120,60,20,0.13)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H); }
  else if (t === 'aurora') {
    for (let i = 0; i < 5; i++) {
      const x = ((i * 260 + G.time * 22) % (VIEW_W + 200)) - 100;
      const hue = (i * 70 + 160) % 360;
      const g = ctx.createLinearGradient(x, 0, x + 60, 0);
      g.addColorStop(0, `hsla(${hue},80%,60%,0)`);
      g.addColorStop(0.5, `hsla(${hue},80%,60%,0.16)`);
      g.addColorStop(1, `hsla(${hue},80%,60%,0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x, 0, 60, VIEW_H);
    }
  }
  // Vignette malam: gelap menutup dari tepi layar.
  const d = darkness(G.dayTime, G.weather.type);
  if (d > 0.3) {
    const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.32, VIEW_W / 2, VIEW_H / 2, VIEW_H * 0.85);
    g.addColorStop(0, 'rgba(6,9,26,0)');
    g.addColorStop(1, `rgba(6,9,26,${0.5 * d})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

export function render(ctx, G) {
  ctx.save();
  // Langit = warna dasar layar (dunia menutupi sebagian besar; langit terlihat di tepi dunia).
  ctx.fillStyle = skyGradient(ctx, G.dayTime);
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const z = G.cam.zoom;
  ctx.setTransform(z, 0, 0, z, -G.cam.x * z, -G.cam.y * z);
  drawGround(ctx, G);
  const nodes = [...G.world.shards, ...G.world.trees, ...G.world.rocks, ...G.world.vents, ...G.world.berries];
  for (const n of nodes) if (n.alive && inView(G, n.x, n.y, 60)) drawNode(ctx, G, n);
  // Ward Ring di sekitar Heart-Lantern.
  if (G.time < G.wardUntil) {
    ctx.strokeStyle = 'rgba(255,209,102,0.7)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 10]);
    ctx.beginPath(); ctx.arc(G.heart.x, G.heart.y, 220, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]);
  }
  drawHeart(ctx, G);
  for (const post of G.posts) if (inView(G, post.x, post.y, 60)) drawPost(ctx, G, post);
  for (const w of G.wisps) {
    if (!inView(G, w.x, w.y, 40)) continue;
    ctx.fillStyle = radial(ctx, w.x, w.y, 26, 'rgba(255,209,102,0.55)', 'rgba(255,209,102,0)');
    ctx.beginPath(); ctx.arc(w.x, w.y, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#FFD166';
    ctx.beginPath(); ctx.arc(w.x, w.y, 8 + Math.sin(G.time * 5 + w.t) * 1.5, 0, Math.PI * 2); ctx.fill();
  }
  const all = [...G.enemies].sort((a, b) => a.y - b.y);
  for (const e of all) if (inView(G, e.x, e.y, 60)) drawEnemy(ctx, G, e);
  drawPlayer(ctx, G);
  // Partikel + cincin + floating text.
  for (const pt of G.fx.particles) {
    if (!inView(G, pt.x, pt.y, 10)) continue;
    ctx.globalAlpha = Math.max(0, pt.life / pt.max);
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const r of G.fx.rings) {
    ctx.strokeStyle = `rgba(255,209,102,${Math.max(0, r.life / r.maxLife)})`;
    ctx.lineWidth = 5;
    ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2); ctx.stroke();
  }
  ctx.font = 'bold 13px monospace'; ctx.textAlign = 'center';
  for (const f of G.fx.floats) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1; ctx.textAlign = 'left';
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  // Cahaya + cuaca (ruang layar).
  drawDarkness(ctx, G);
  drawWeatherOverlay(ctx, G);
  ctx.restore();
  // HUD selalu terakhir, di ruang layar.
  if (G.mode === 'menu') { drawMenu(ctx, G); return; }
  drawHUD(ctx, G);
  if (G.mode === 'gameover') drawGameOver(ctx, G);
  if (G.mode === 'paused') drawPaused(ctx);
}
