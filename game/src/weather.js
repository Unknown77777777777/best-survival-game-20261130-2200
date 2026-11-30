// EMBERVEIL — weather.js: cuaca independen dari siklus hari, berubah tiap 45-75 detik.
// Efek: Dust Storm (hunger 2x, glow shard redup), Fog (cahaya -30%, spawn dekat),
// Ash Rain (cahaya -20%, Umbra -30% cepat), Aurora (cahaya +50%, shard regen cepat).
import { streamRng, range } from './rng.js';

export const WEATHER_TYPES = ['clear', 'dust', 'fog', 'ash', 'aurora'];
export const WEATHER_LABEL = { clear: 'Cerah', dust: 'Badai Debu', fog: 'Kabut', ash: 'Hujan Abu', aurora: 'Aurora' };

export function createWeather(seed) {
  return { type: 'clear', t: 0, dur: 60, rng: streamRng(seed, 'weather'), nextIn: 50 };
}

// Pilih cuaca berikutnya; aurora langka (8%), sisanya merata. Malam condong ke ash/aurora.
export function pickNext(w, isNight) {
  const r = w.rng();
  if (r < 0.08) return 'aurora';
  if (isNight) return r < 0.45 ? 'ash' : r < 0.7 ? 'fog' : 'clear';
  return r < 0.35 ? 'dust' : r < 0.6 ? 'fog' : 'clear';
}

export function updateWeather(w, dt, isNight) {
  w.t += dt;
  if (w.t >= w.dur) {
    w.type = pickNext(w, isNight);
    w.t = 0;
    w.dur = range(w.rng, 45, 75);
    return w.type; // cuaca baru -> HUD boleh umumkan
  }
  return null;
}

// Pengali radius cahaya dari cuaca (1 = normal).
export function lightRadiusFactor(type) {
  if (type === 'fog') return 0.7;
  if (type === 'ash') return 0.8;
  if (type === 'aurora') return 1.5;
  return 1;
}
export function hungerFactor(type) { return type === 'dust' ? 2 : 1; }
export function enemySpeedFactor(type) { return type === 'ash' ? 0.7 : 1; }
export function shardGlowFactor(type) { return type === 'dust' ? 0.45 : 1; }
