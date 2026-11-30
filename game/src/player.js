// EMBERVEIL — player.js: gerak, stats health/hunger, animasi sederhana.
import { PLAYER_SPEED, WORLD_W, WORLD_H, HUNGER_DRAIN, HUNGER_HEAL_NEAR_LIGHT, STARVE_DAMAGE } from './config.js';
import { hungerFactor } from './weather.js';
import { nearExternalLight } from './light.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, faceX: 1, faceY: 0,
    health: 100, hunger: 100,
    torchUntil: 0, burstCd: 0, burstFx: 0, walkPhase: 0, moving: false,
  };
}

export function updatePlayer(G, dt) {
  const p = G.player;
  const a = G.input.axis();
  p.moving = a.x !== 0 || a.y !== 0;
  p.vx = a.x * PLAYER_SPEED; p.vy = a.y * PLAYER_SPEED;
  p.x = Math.max(24, Math.min(WORLD_W - 24, p.x + p.vx * dt));
  p.y = Math.max(24, Math.min(WORLD_H - 24, p.y + p.vy * dt));
  if (p.moving) { p.faceX = a.x || p.faceX; p.faceY = a.y || p.faceY; p.walkPhase += dt * 10; }

  // Hunger: berkurang terus; 2x saat Dust Storm; pulih dekat cahaya.
  const drain = HUNGER_DRAIN * hungerFactor(G.weather.type);
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (nearExternalLight(G, p.x, p.y)) p.hunger = Math.min(100, p.hunger + HUNGER_HEAL_NEAR_LIGHT * dt);
  if (p.hunger <= 0) p.health = Math.max(0, p.health - STARVE_DAMAGE * dt);

  if (p.burstCd > 0) p.burstCd -= dt;
  if (p.burstFx > 0) p.burstFx -= dt;
}
