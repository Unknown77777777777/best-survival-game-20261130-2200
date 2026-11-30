// EMBERVEIL — daynight.js: siklus hari (Siang 120 dtk / Senja 60 dtk / Malam 60 dtk),
// interpolasi warna langit, dan fase saat ini.
import { PHASE, DAY_LENGTH, PALETTE } from './config.js';

export function phaseAt(dayTime) {
  if (dayTime < PHASE.DAY) return 'day';
  if (dayTime < PHASE.DAY + PHASE.DUSK) return 'dusk';
  return 'night';
}
export function phaseName(p) { return p === 'day' ? 'Siang' : p === 'dusk' ? 'Senja' : 'Malam'; }

// Interpolasi dua warna hex -> rgb string.
function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
export function lerpColor(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// Warna langit pada waktu hari tertentu; transisi mulus antar fase.
// t dalam [0, DAY_LENGTH). day->dusk di 120, dusk->night di 180, night->day di 240/0.
export function skyColors(dayTime) {
  const D = PHASE.DAY, U = PHASE.DAY + PHASE.DUSK;
  if (dayTime < D - 15) return { top: PALETTE.skyDayTop, bottom: PALETTE.skyDayBottom, k: 0 };
  if (dayTime < D) { // 15 detik terakhir siang -> senja
    const t = (dayTime - (D - 15)) / 15;
    return { top: lerpColor(PALETTE.skyDayTop, PALETTE.skyDuskTop, t), bottom: lerpColor(PALETTE.skyDayBottom, PALETTE.skyDuskBottom, t), k: t };
  }
  if (dayTime < U - 15) return { top: PALETTE.skyDuskTop, bottom: PALETTE.skyDuskBottom, k: 1 };
  if (dayTime < U) {
    const t = (dayTime - (U - 15)) / 15;
    return { top: lerpColor(PALETTE.skyDuskTop, PALETTE.skyNightTop, t), bottom: lerpColor(PALETTE.skyDuskBottom, PALETTE.skyNightBottom, t), k: 1 + t };
  }
  if (dayTime < DAY_LENGTH - 15) return { top: PALETTE.skyNightTop, bottom: PALETTE.skyNightBottom, k: 2 };
  const t = (dayTime - (DAY_LENGTH - 15)) / 15; // fajar: malam -> siang
  return { top: lerpColor(PALETTE.skyNightTop, PALETTE.skyDayTop, t), bottom: lerpColor(PALETTE.skyNightBottom, PALETTE.skyDayBottom, t), k: 2 + t };
}

// 0 = terang penuh (siang), 1 = gelap penuh (malam). Dipakai untuk overlay kegelapan.
export function darkness(dayTime, weather) {
  const p = phaseAt(dayTime);
  let d = p === 'day' ? 0.08 : p === 'dusk' ? 0.45 : 0.88;
  if (weather === 'fog') d = Math.min(1, d + 0.08);
  if (weather === 'ash') d = Math.min(1, d + 0.05);
  return d;
}

// Format jam HUD: "Hari 1 — Siang 01:23" (sisa waktu fase).
export function clockText(day, dayTime) {
  const p = phaseAt(dayTime);
  const start = p === 'day' ? 0 : p === 'dusk' ? PHASE.DAY : PHASE.DAY + PHASE.DUSK;
  const len = p === 'day' ? PHASE.DAY : p === 'dusk' ? PHASE.DUSK : PHASE.NIGHT;
  const remain = Math.max(0, Math.ceil(len - (dayTime - start)));
  const mm = String(Math.floor(remain / 60)).padStart(2, '0');
  const ss = String(remain % 60).padStart(2, '0');
  return `Hari ${day} — ${phaseName(p)} ${mm}:${ss}`;
}
