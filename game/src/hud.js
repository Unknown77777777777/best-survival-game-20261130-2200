// EMBERVEIL — hud.js: semua HUD + layar awal / game over + pesan tengah layar.
// Panel semi-transparan #1A0B2E border emas #FFD166, font monospace sistem.
import { PALETTE, RECIPES, VIEW_W, VIEW_H } from './config.js';
import { clockText, phaseAt } from './daynight.js';
import { WEATHER_LABEL } from './weather.js';
import { canAfford } from './crafting.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(26,11,46,0.78)';
  ctx.strokeStyle = PALETTE.hudGold;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
}

function bar(ctx, x, y, w, h, frac, color, bg = '#3A2A4A') {
  ctx.fillStyle = bg; ctx.beginPath(); ctx.roundRect(x, y, w, h, 4); ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, Math.max(4, w * Math.max(0, Math.min(1, frac))), h, 4); ctx.fill();
}

// Nyala api kecil (health) — segitiga + lingkaran berdenyut.
function drawFlame(ctx, x, y, s, frac) {
  const h = s * (0.55 + 0.45 * frac);
  ctx.fillStyle = frac > 0.5 ? '#FF9E00' : frac > 0.25 ? '#FF7A00' : '#FF3B3B';
  ctx.beginPath();
  ctx.moveTo(x, y - h);
  ctx.quadraticCurveTo(x + s * 0.55, y - h * 0.3, x + s * 0.3, y);
  ctx.quadraticCurveTo(x, y + s * 0.2, x - s * 0.3, y);
  ctx.quadraticCurveTo(x - s * 0.55, y - h * 0.3, x, y - h);
  ctx.fill();
  ctx.fillStyle = '#FFE9A8';
  ctx.beginPath(); ctx.arc(x, y - h * 0.25, s * 0.2, 0, Math.PI * 2); ctx.fill();
}

// Ikon lentera kecil (hunger).
function drawLanternIcon(ctx, x, y, s, frac) {
  ctx.strokeStyle = PALETTE.hudGold; ctx.lineWidth = 1.5;
  ctx.fillStyle = `rgba(255,209,102,${0.25 + 0.75 * frac})`;
  ctx.beginPath(); ctx.roundRect(x - s * 0.35, y - s * 0.4, s * 0.7, s * 0.8, 3); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - s * 0.45, y - s * 0.4); ctx.lineTo(x, y - s * 0.65); ctx.lineTo(x + s * 0.45, y - s * 0.4); ctx.stroke();
}

export function drawHUD(ctx, G) {
  const p = G.player;
  ctx.save();
  ctx.textBaseline = 'middle';
  // --- Kiri atas: health, hunger, hari/jam/fase, cuaca.
  panel(ctx, 12, 12, 300, 116);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 15px monospace';
  drawFlame(ctx, 34, 38, 13, p.health / 100);
  ctx.fillText(`HP ${Math.ceil(p.health)}`, 52, 38);
  bar(ctx, 146, 31, 144, 12, p.health / 100, '#FF6B35');
  drawLanternIcon(ctx, 34, 66, 13, p.hunger / 100);
  ctx.fillText(`Hunger ${Math.ceil(p.hunger)}`, 52, 66);
  bar(ctx, 146, 59, 144, 12, p.hunger / 100, '#FFD166');
  ctx.font = '14px monospace';
  ctx.fillText(clockText(G.day, G.dayTime), 20, 94);
  const phase = phaseAt(G.dayTime);
  ctx.fillStyle = phase === 'day' ? '#FFE9A8' : phase === 'dusk' ? '#FF8C42' : '#8FA8D8';
  ctx.fillText(`Cuaca: ${WEATHER_LABEL[G.weather.type]}`, 20, 112 - 0); // baris bawah panel
  // --- Kanan atas: nyala Heart-Lantern + musuh tersisa.
  panel(ctx, VIEW_W - 312, 12, 300, 64);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 14px monospace';
  ctx.fillText('Heart-Lantern', VIEW_W - 300, 30);
  bar(ctx, VIEW_W - 300, 42, 200, 12, G.heart.flame / 100, '#FF9E00');
  ctx.fillText(`${Math.ceil(G.heart.flame)}`, VIEW_W - 92, 48);
  ctx.font = '13px monospace';
  const remain = Math.max(0, (G.nightTotal || 0) - (G.nightKilled || 0));
  ctx.fillText(phase === 'night' ? `Umbra tersisa: ${remain}` : 'Umbra: — (siang aman)', VIEW_W - 300, 66);
  // --- Bawah: inventory 4 slot + panel craft.
  panel(ctx, 12, VIEW_H - 118, 560, 106);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 13px monospace';
  ctx.fillText('Inventory', 24, VIEW_H - 104);
  const slots = [
    { k: 'shard', name: 'Shard', color: '#FFF3B0' },
    { k: 'resin', name: 'Resin', color: '#C77D3A' },
    { k: 'flint', name: 'Flint', color: '#9CA3AF' },
    { k: 'sulfur', name: 'Sulfur', color: '#E8D44D' },
  ];
  slots.forEach((s, i) => {
    const x = 24 + i * 135, y = VIEW_H - 88;
    ctx.fillStyle = 'rgba(255,209,102,0.12)';
    ctx.beginPath(); ctx.roundRect(x, y, 122, 52, 6); ctx.fill();
    ctx.strokeStyle = 'rgba(255,209,102,0.5)'; ctx.stroke();
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 8); ctx.lineTo(x + 28, y + 22); ctx.lineTo(x + 18, y + 36); ctx.lineTo(x + 8, y + 22);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = PALETTE.hudText; ctx.font = '12px monospace';
    ctx.fillText(s.name, x + 36, y + 16);
    ctx.font = 'bold 16px monospace';
    ctx.fillText(`x${G.inv[s.k]}`, x + 36, y + 36);
  });
  // Panel craft.
  panel(ctx, 584, VIEW_H - 118, 684, 106);
  ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 13px monospace';
  ctx.fillText('Craft [1-4] — Spasi: Burst (1 Shard) — E: Interact — M: Suara — P: Pause', 596, VIEW_H - 104);
  RECIPES.forEach((r, i) => {
    const x = 596 + i * 168, y = VIEW_H - 88;
    const ok = canAfford(G, r);
    const blink = !ok && Math.floor(G.time * 4) % 2 === 0;
    ctx.fillStyle = ok ? 'rgba(255,209,102,0.14)' : blink ? 'rgba(255,59,59,0.35)' : 'rgba(255,59,59,0.12)';
    ctx.beginPath(); ctx.roundRect(x, y, 158, 52, 6); ctx.fill();
    ctx.strokeStyle = ok ? PALETTE.hudGold : '#FF3B3B'; ctx.stroke();
    ctx.fillStyle = PALETTE.hudText; ctx.font = 'bold 12px monospace';
    ctx.fillText(`[${r.key}] ${r.name}`, x + 8, y + 14);
    ctx.font = '11px monospace';
    const cost = Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + ');
    ctx.fillText(cost, x + 8, y + 32);
    ctx.fillStyle = '#C9BFA5';
    ctx.fillText(r.desc, x + 8, y + 45);
  });
  // Pesan tengah layar.
  if (G.msg && G.time < G.msg.until) {
    ctx.font = 'bold 22px monospace';
    const w = ctx.measureText(G.msg.text).width;
    panel(ctx, (VIEW_W - w) / 2 - 16, 150, w + 32, 40);
    ctx.fillStyle = PALETTE.hudText;
    ctx.fillText(G.msg.text, (VIEW_W - w) / 2, 171);
  }
  // Indikator burst cooldown / torch aktif.
  if (G.time < p.torchUntil) {
    ctx.font = '13px monospace'; ctx.fillStyle = '#FF9E00';
    ctx.fillText(`Torch: ${Math.ceil(p.torchUntil - G.time)} dtk`, 20, VIEW_H - 132);
  }
  if (G.prism > 0) {
    ctx.font = '13px monospace'; ctx.fillStyle = '#FFF3B0';
    ctx.fillText(`Prism Lv${G.prism} (shard +${1 + G.prism})`, 180, VIEW_H - 132);
  }
  ctx.restore();
}

export function drawMenu(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(11,16,38,0.72)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FFD166'; ctx.font = 'bold 64px monospace';
  ctx.fillText('EMBERVEIL', VIEW_W / 2, 190);
  ctx.fillStyle = '#F4E9CD'; ctx.font = '20px monospace';
  ctx.fillText('Survival of the Last Lantern-Keeper', VIEW_W / 2, 232);
  ctx.font = '16px monospace';
  ctx.fillText('Siang kumpulkan cahaya. Senja craft & build. Malam bertahan dari kegelapan.', VIEW_W / 2, 280);
  ctx.fillText('Jaga Heart-Lantern tetap menyala — kalau padam, semuanya berakhir.', VIEW_W / 2, 308);
  ctx.fillStyle = '#FFD166'; ctx.font = 'bold 22px monospace';
  ctx.fillText('— Klik untuk mulai —', VIEW_W / 2, 380);
  ctx.fillStyle = '#F4E9CD'; ctx.font = '15px monospace';
  ctx.fillText('WASD / Panah: gerak   •   Klik: gather / serang   •   E: interact', VIEW_W / 2, 440);
  ctx.fillText('Spasi: Light Burst (1 Shard)   •   1-4: craft   •   M: suara   •   P: pause', VIEW_W / 2, 468);
  ctx.fillText('Skor = hari bertahan + shard terkumpul. Tidak ada layar menang — bertahanlah.', VIEW_W / 2, 496);
  ctx.restore();
}

export function drawGameOver(ctx, G) {
  ctx.save();
  ctx.fillStyle = 'rgba(11,16,38,0.82)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#FF3B3B'; ctx.font = 'bold 56px monospace';
  ctx.fillText('LENTERA PADAM', VIEW_W / 2, 260);
  ctx.fillStyle = '#F4E9CD'; ctx.font = '22px monospace';
  ctx.fillText(G.gameOverReason || 'Kegelapan menang.', VIEW_W / 2, 310);
  ctx.fillText(`Hari bertahan: ${G.day}   •   Shard terkumpul: ${G.totalShards}   •   Umbra dimusnahkan: ${G.kills}`, VIEW_W / 2, 360);
  ctx.fillStyle = '#FFD166'; ctx.font = 'bold 26px monospace';
  ctx.fillText(`SKOR: ${G.score}`, VIEW_W / 2, 410);
  ctx.fillStyle = '#F4E9CD'; ctx.font = '18px monospace';
  ctx.fillText('Tekan R untuk main lagi', VIEW_W / 2, 470);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(11,16,38,0.6)'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#F4E9CD'; ctx.font = 'bold 40px monospace';
  ctx.fillText('PAUSE', VIEW_W / 2, VIEW_H / 2);
  ctx.font = '16px monospace';
  ctx.fillText('Tekan P / Esc untuk lanjut', VIEW_W / 2, VIEW_H / 2 + 36);
  ctx.restore();
}
