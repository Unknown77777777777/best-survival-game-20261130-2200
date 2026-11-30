// EMBERVEIL — crafting.js: 4 resep, validasi, konsumsi resource, efek tiap resep.
import { RECIPES, POST_MAX, TORCH_DURATION, WARD_DURATION } from './config.js';

export function canAfford(G, recipe) {
  for (const [k, v] of Object.entries(recipe.cost)) if ((G.inv[k] || 0) < v) return false;
  return true;
}

export function tryCraft(G, index, fx) {
  const recipe = RECIPES[index];
  if (!recipe) return null;
  if (recipe.key === '1' && G.posts.length >= POST_MAX) {
    G.audio.fail();
    G.msg = { text: 'Lantern Post sudah maks (12)!', until: G.time + 2 };
    return 'Maks 12 tiang!';
  }
  if (!canAfford(G, recipe)) {
    G.audio.fail();
    G.msg = { text: `Resource kurang untuk ${recipe.name}!`, until: G.time + 2 };
    return 'Resource kurang!';
  }
  for (const [k, v] of Object.entries(recipe.cost)) G.inv[k] -= v;
  const p = G.player;
  if (index === 0) {
    G.posts.push({ x: p.x + 26, y: p.y + 10, flame: 100 });
    fx.floatText(G, p.x, p.y - 30, 'Lantern Post berdiri!', '#FFD166');
  } else if (index === 1) {
    p.torchUntil = G.time + TORCH_DURATION;
    fx.floatText(G, p.x, p.y - 30, 'Bright Torch menyala 90 dtk!', '#FF9E00');
  } else if (index === 2) {
    G.wardUntil = G.time + WARD_DURATION;
    fx.floatText(G, G.heart.x, G.heart.y - 70, 'Ward Ring aktif 60 dtk!', '#FFD166');
  } else if (index === 3) {
    G.prism = Math.min(3, G.prism + 1);
    fx.floatText(G, p.x, p.y - 30, `Solar Prism Lv${G.prism}! Shard +${1 + G.prism}`, '#FFF3B0');
  }
  G.audio.craft();
  return `${recipe.name} dibuat!`;
}
