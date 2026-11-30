// EMBERVEIL — effects.js: partikel (maks 200), floating text "+1", cincin Light Burst,
// vignette. Semua partikel memakai stream RNG bersumber seed — bukan Math.random.
import { MAX_PARTICLES } from './config.js';
import { streamRng, range } from './rng.js';

export function createFx(seed) {
  return { particles: [], floats: [], rings: [], rng: streamRng(seed, 'fx') };
}

export function burst(fx, x, y, color, n) {
  for (let i = 0; i < n; i++) {
    if (fx.particles.length >= MAX_PARTICLES) return;
    const a = fx.rng() * Math.PI * 2, sp = range(fx.rng, 30, 120);
    fx.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: range(fx.rng, 0.3, 0.8), max: 0.8, color, r: range(fx.rng, 2, 4.5) });
  }
}
export function ring(fx, x, y, radius) { fx.rings.push({ x, y, r: 10, max: radius, life: 0.6, maxLife: 0.6 }); }
export function floatText(fx, x, y, text, color) { fx.floats.push({ x, y, text, color, life: 1.4 }); }

export function updateFx(fx, dt) {
  for (const p of fx.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96; }
  fx.particles = fx.particles.filter((p) => p.life > 0);
  for (const f of fx.floats) { f.life -= dt; f.y -= 26 * dt; }
  fx.floats = fx.floats.filter((f) => f.life > 0);
  for (const r of fx.rings) { r.life -= dt; r.r += (r.max - r.r) * dt * 8; }
  fx.rings = fx.rings.filter((r) => r.life > 0);
}

// Partikel cuaca ambient (debu / abu / aurora), ditambah secukupnya sampai batas.
export function ambientParticles(fx, G, dt, cam) {
  const type = G.weather.type;
  if (type === 'clear') return;
  if (fx.particles.length >= MAX_PARTICLES - 20) return;
  const r = fx.rng;
  const vx = cam.x + r() * 1280, vy = cam.y + r() * 720;
  if (type === 'dust') fx.particles.push({ x: vx, y: vy, vx: -90 - r() * 60, vy: 6, life: 1.6, max: 1.6, color: '#C89B5A', r: 2 + r() * 2 });
  else if (type === 'ash') fx.particles.push({ x: vx, y: vy, vx: -8, vy: 55 + r() * 40, life: 2.2, max: 2.2, color: '#8A7A6A', r: 1.5 + r() * 2 });
  else if (type === 'fog') fx.particles.push({ x: vx, y: vy, vx: 12, vy: 2, life: 2.5, max: 2.5, color: '#C9CFD6', r: 3 + r() * 4 });
}
