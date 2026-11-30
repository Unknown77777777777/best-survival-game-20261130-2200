// EMBERVEIL — config.js: semua konstanta game (palet, durasi, harga, kecepatan).
export const WORLD_W = 2400;
export const WORLD_H = 1800;
export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PALETTE = {
  skyDayTop: '#FFE9A8', skyDayBottom: '#7EC8E3',
  skyDuskTop: '#FF8C42', skyDuskBottom: '#6A2C70',
  skyNightTop: '#0B1026', skyNightBottom: '#1B2A4A',
  lightCore: '#FFD166', lightEdge: '#FF9E00',
  shardCore: '#FFF3B0', shardGlow: '#FFD166',
  resin: '#C77D3A', flint: '#6B7280', sulfur: '#E8D44D',
  umbra: '#1A0B2E', eyeRed: '#FF3B3B', eyeYellow: '#FFD166', eyePurple: '#B14EFF',
  sunreach: '#D9C58F', hollowwood: '#3B5D3B', ashen: '#4A4440',
  hudText: '#F4E9CD', hudPanel: '#1A0B2E', hudGold: '#FFD166',
};

export const PHASE = { DAY: 120, DUSK: 60, NIGHT: 60 };
export const DAY_LENGTH = PHASE.DAY + PHASE.DUSK + PHASE.NIGHT; // 240 detik

export const PLAYER_SPEED = 180;
export const CLICK_RANGE = 90;
export const BURST_RADIUS = 160;
export const BURST_COST_SHARD = 1;
export const BURST_COOLDOWN = 2;

export const HEART = { x: 1200, y: 900, radius: 260, flameMax: 100 };
export const PLAYER_LIGHT_RADIUS = 110;
export const POST_LIGHT_RADIUS = 140;
export const POST_MAX = 12;
export const TORCH_BONUS_RADIUS = 60;
export const TORCH_DURATION = 90;
export const WARD_RADIUS = 220;
export const WARD_DURATION = 60;

export const HUNGER_DRAIN = 1;      // per detik
export const HUNGER_HEAL_NEAR_LIGHT = 2; // per detik dekat cahaya
export const STARVE_DAMAGE = 2;     // health per detik saat hunger 0
export const DAWN_HEAL = 10;

export const RECIPES = [
  { key: '1', name: 'Lantern Post', cost: { resin: 2, flint: 1 }, desc: 'Tiang lentera 140px' },
  { key: '2', name: 'Bright Torch', cost: { shard: 1, sulfur: 1 }, desc: 'Cahaya +60px, 90 dtk' },
  { key: '3', name: 'Ward Ring', cost: { flint: 3, shard: 1 }, desc: 'Blokir Umbra 60 dtk' },
  { key: '4', name: 'Solar Prism', cost: { shard: 2, resin: 1 }, desc: 'Shard +1 ekstra' },
];

export const ENEMY = {
  creeper: { speed: 60, hp: 1, touch: 6, lanternDmg: 0.9 },
  lurker: { speed: 150, hp: 1, touch: 8, lanternDmg: 0 },
  devourer: { speed: 45, hp: 2, touch: 14, lanternDmg: 3.0 },
};

export const SEED_DEFAULT = 1;
export const MAX_PARTICLES = 200;
export const RESOURCE_NAMES = { shard: 'Solar Shard', resin: 'Resin', flint: 'Flint', sulfur: 'Sulfur' };
