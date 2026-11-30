// EMBERVEIL — main.js: bootstrap, game loop fixed timestep 60 Hz, state machine
// (menu / playing / paused / gameover), parsing ?shot= & ?seed=.
import { VIEW_W, VIEW_H, DAY_LENGTH, SEED_DEFAULT, DAWN_HEAL, WORLD_W, WORLD_H, HEART } from './config.js';
import { streamRng } from './rng.js';
import { Input } from './input.js';
import { generateWorld, playerSpawn } from './world.js';
import { createPlayer, updatePlayer } from './player.js';
import { spawnNight, spawnWisps, updateEnemies, createEnemy } from './enemies.js';
import { clickWorld, updateResources, respawnMorningShards, harvest } from './resources.js';
import { phaseAt } from './daynight.js';
import { createWeather, updateWeather } from './weather.js';
import { tryCraft } from './crafting.js';
import { tryLightBurst } from './combat.js';
import { AudioSys } from './audio.js';
import { createFx, updateFx, ambientParticles, burst as fxBurst, ring as fxRing, floatText as fxFloat } from './effects.js';
import { render } from './renderer.js';

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '', 10);
const SEED = Number.isSafeInteger(seed) ? seed : SEED_DEFAULT;
const SHOT = params.get('shot'); // day | dusk | night | null

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function newGame() {
  const world = generateWorld(SEED);
  const spawn = playerSpawn(world);
  const G = {
    seed: SEED, time: 0, day: 1, dayTime: 0, night: 0,
    mode: SHOT ? 'playing' : 'menu',
    world, heart: world.heart,
    player: createPlayer(spawn.x, spawn.y),
    inv: { shard: 0, resin: 0, flint: 0, sulfur: 0 },
    totalShards: 0, prism: 0, posts: [], wardUntil: 0,
    enemies: [], wisps: [], nightTotal: 0, nightKilled: 0, kills: 0,
    weather: createWeather(SEED),
    fx: createFx(SEED),
    input: null, audio: new AudioSys(),
    msg: null, gameOverReason: '', score: 0,
    cam: { x: 0, y: 0, zoom: 1 },
    prevPhase: 'day', shot: SHOT,
    shotSteps: 0, frozen: false, shotFrozenDone: false, // staging ?shot=: maju tepat 90 langkah lalu beku (deterministik)
  };
  G.input = new Input(canvas);
  // Adapter efek supaya modul lain bisa memanggil fx.* lewat satu objek.
  G.fxApi = {
    burst: (g, x, y, c, n) => fxBurst(g.fx, x, y, c, n),
    ring: (g, x, y, r) => fxRing(g.fx, x, y, r),
    floatText: (g, x, y, t, c) => fxFloat(g.fx, x, y, t, c),
  };
  spawnWisps(G);
  if (SHOT) applyShot(G, SHOT);
  G.prevPhase = phaseAt(G.dayTime); // staging shot tidak boleh memicu spawn malam ganda
  return G;
}

// Staging deterministik untuk screenshot (?shot=day|dusk|night, seed sama).
function applyShot(G, shot) {
  const fx = G.fxApi;
  if (shot === 'day') {
    G.dayTime = 60; // tengah hari
    const s = G.world.shards[0];
    G.player.x = s.x + 70; G.player.y = s.y + 46;
    G.inv = { shard: 5, resin: 3, flint: 2, sulfur: 1 };
    G.totalShards = 5;
    G.weather.type = 'clear';
    G.msg = { text: 'Siang — kumpulkan Solar Shard!', until: 9999 };
  } else if (shot === 'dusk') {
    G.dayTime = 150; // senja
    G.player.x = 1060; G.player.y = 820;
    G.posts.push({ x: G.player.x + 60, y: G.player.y - 10, flame: 100 });
    G.inv = { shard: 4, resin: 2, flint: 3, sulfur: 2 };
    G.totalShards = 4;
    G.weather.type = 'clear';
    G.msg = { text: 'Senja — bangun & craft sebelum malam!', until: 9999 };
  } else if (shot === 'night') {
    G.dayTime = 210; // malam
    G.night = 1; G.day = 1;
    G.player.x = 1000; G.player.y = 820;
    G.heart.flame = 90;
    G.inv = { shard: 3, resin: 1, flint: 2, sulfur: 1 };
    G.totalShards = 3;
    G.weather.type = 'clear';
    const rng = streamRng(SEED, 'shot-night');
    const kinds = ['creeper', 'creeper', 'lurker', 'creeper', 'lurker'];
    kinds.forEach((k, i) => {
      const a = (i / kinds.length) * Math.PI * 2 + 0.4;
      const d = 230 + rng() * 120;
      G.enemies.push(createEnemy(k, G.player.x + Math.cos(a) * d, G.player.y + Math.sin(a) * d * 0.7));
    });
    G.nightTotal = 5; G.nightKilled = 0;
    G.player.burstFx = 0.6;
    fx.ring(G, G.player.x, G.player.y, 160);
    // Cincin burst dipertahankan selama staging (screenshot diambil ~2 dtk kemudian).
    const ring = G.fx.rings[G.fx.rings.length - 1];
    if (ring) { ring.life = 9999; ring.maxLife = 9999; ring.r = 150; }
    fx.burst(G, G.player.x, G.player.y, '#FFD166', 14);
    G.msg = { text: 'Malam tiba — Umbra datang!', until: 9999 };
  }
  snapCamera(G);
}

function snapCamera(G) {
  const z = G.cam.zoom;
  G.cam.x = Math.max(0, Math.min(WORLD_W - VIEW_W / z, G.player.x - VIEW_W / z / 2));
  G.cam.y = Math.max(0, Math.min(WORLD_H - VIEW_H / z, G.player.y - VIEW_H / z / 2));
}

function updateCamera(G, dt) {
  const phase = phaseAt(G.dayTime);
  const targetZoom = phase === 'night' || G.enemies.length > 2 ? 0.92 : 1;
  G.cam.zoom += (targetZoom - G.cam.zoom) * Math.min(1, dt * 2);
  const z = G.cam.zoom;
  const leadX = G.player.faceX * 40, leadY = G.player.faceY * 24;
  const tx = Math.max(0, Math.min(WORLD_W - VIEW_W / z, G.player.x + leadX - VIEW_W / z / 2));
  const ty = Math.max(0, Math.min(WORLD_H - VIEW_H / z, G.player.y + leadY - VIEW_H / z / 2));
  G.cam.x += (tx - G.cam.x) * Math.min(1, dt * 5);
  G.cam.y += (ty - G.cam.y) * Math.min(1, dt * 5);
}

// Konversi klik layar -> koordinat dunia.
function screenToWorld(G, sx, sy) {
  return { x: G.cam.x + sx / G.cam.zoom, y: G.cam.y + sy / G.cam.zoom };
}

function gameOver(G, reason) {
  if (G.mode === 'gameover') return;
  G.mode = 'gameover';
  G.gameOverReason = reason;
  G.score = G.day * 100 + G.totalShards;
  G.audio.setNightDrone(false);
}

let G = newGame();
window.__ember = G; // dipakai skrip verifikasi otomatis (baca state game).

function restart() {
  G = newGame();
  window.__ember = G;
}

function step(dt) {
  if (G.mode !== 'playing') return;
  G.shotSteps++;
  G.time += dt;
  const prevDayTime = G.dayTime;
  G.dayTime += dt;
  // Pergantian fase.
  const phase = phaseAt(G.dayTime);
  if (phase !== G.prevPhase) {
    if (phase === 'night') { G.night++; spawnNight(G); }
    if (phase === 'day' && G.prevPhase === 'night') {
      G.msg = { text: `Hari ${G.day} dimulai — +${DAWN_HEAL} HP`, until: G.time + 3 };
    }
    G.prevPhase = phase;
  }
  // Bungkus hari.
  if (G.dayTime >= DAY_LENGTH) {
    G.dayTime -= DAY_LENGTH;
    G.day++;
    G.player.health = Math.min(100, G.player.health + DAWN_HEAL);
    respawnMorningShards(G);
    spawnWisps(G);
    G.prevPhase = phaseAt(G.dayTime);
  }
  // Cuaca.
  const wNew = updateWeather(G.weather, dt, phase === 'night');
  if (wNew) G.msg = { text: `Cuaca berubah: ${wNew}`, until: G.time + 2.5 };
  // Heart-Lantern pulih pelan di siang hari.
  if (phase === 'day') G.heart.flame = Math.min(100, G.heart.flame + 0.4 * dt);

  updatePlayer(G, dt);
  updateResources(G, dt);
  updateEnemies(G, dt, G.fxApi);
  updateFx(G.fx, dt);
  ambientParticles(G.fx, G, dt, G.cam);
  updateCamera(G, dt);

  // Input: klik, craft, burst, interact, pause, mute.
  for (const c of G.input.clickQueue) {
    const w = screenToWorld(G, c.x, c.y);
    const res = clickWorld(G, w.x, w.y, G.fxApi);
    if (res) G.msg = { text: res, until: G.time + 1.5 };
  }
  G.input.clickQueue.length = 0;
  if (G.input.hit(' ')) {
    const res = tryLightBurst(G, G.fxApi);
    if (res) G.msg = { text: res, until: G.time + 1.5 };
  }
  for (let i = 0; i < 4; i++) {
    if (G.input.hit(String(i + 1))) {
      const res = tryCraft(G, i, G.fxApi);
      if (res) G.msg = { text: res, until: G.time + 1.8 };
    }
  }
  if (G.input.hit('e')) {
    // Interact: harvest node terdekat dalam 90px.
    let best = null, bd = 90;
    const all = [...G.world.shards, ...G.world.trees, ...G.world.rocks, ...G.world.vents, ...G.world.berries];
    for (const n of all) {
      if (!n.alive) continue;
      const d = Math.hypot(n.x - G.player.x, n.y - G.player.y);
      if (d < bd) { bd = d; best = n; }
    }
    if (best) {
      const res = harvest(G, best, G.fxApi);
      if (res) G.msg = { text: res, until: G.time + 1.5 };
    }
  }
  if (G.input.hit('m')) {
    const muted = G.audio.toggleMute();
    G.msg = { text: muted ? 'Suara: mati' : 'Suara: hidup', until: G.time + 1.5 };
  }
  if (G.input.hit('p') || G.input.hit('Escape')) { G.mode = 'paused'; G.justPaused = true; }
  G.input.consume(' ', '1', '2', '3', '4', 'e', 'm', 'p', 'Escape');
  G.audio.setNightDrone(phase === 'night' && !G.audio.muted);

  if (G.player.health <= 0) gameOver(G, 'Kamu tumbang dalam kegelapan.');
  else if (G.heart.flame <= 0) gameOver(G, 'Heart-Lantern padam — Lembah Vesper gelap selamanya.');
}

function handleMetaKeys() {
  // Tombol di luar loop bermain: mulai (klik), pause lanjut, restart.
  // justPaused: tombol P yang barusan mem-pause tidak boleh langsung me-resume
  // di frame yang sama (pressed masih tersimpan sampai akhir frame).
  if ((G.input.hit('p') || G.input.hit('Escape')) && !G.justPaused) {
    if (G.mode === 'paused') G.mode = 'playing';
  }
  if (G.mode === 'menu' && G.input.clickQueue.length > 0) {
    G.input.clickQueue.length = 0;
    G.audio.ensure();
    G.mode = 'playing';
    G.msg = { text: 'Hari 1 — kumpulkan Solar Shard di Sunreach!', until: G.time + 3.5 };
  }
  if (G.mode === 'gameover' && G.input.hit('r')) restart();
  if (G.mode === 'paused') G.input.clickQueue.length = 0;
}

// Fixed timestep 60 Hz; waktu game dari akumulator internal (bukan Date.now).
let last = 0, acc = 0;
function frame(ts) {
  requestAnimationFrame(frame);
  if (!last) last = ts;
  let dt = (ts - last) / 1000;
  last = ts;
  if (dt > 0.25) dt = 0.25;
  // Staging ?shot=: beku setelah tepat 90 langkah (1,5 dtk game) supaya screenshot
  // deterministik; input apa pun (klik/tombol) mencairkan dan game jalan normal.
  if (G.frozen && (G.input.pressed.size > 0 || G.input.clickQueue.length > 0)) G.frozen = false;
  if (!G.frozen) {
    acc += dt;
    const STEP = 1 / 60;
    let n = 0;
    while (acc >= STEP && n < 5) { step(STEP); acc -= STEP; n++; }
    if (n === 5) acc = 0;
    if (G.shot && !G.shotFrozenDone && G.shotSteps >= 90) { G.frozen = true; G.shotFrozenDone = true; }
  } else {
    acc = 0;
  }
  handleMetaKeys();
  G.input.endFrame(); // buffer sekali-tekan dikonsumsi sekali per frame, di sini saja
  G.justPaused = false;
  render(ctx, G);
}
requestAnimationFrame(frame);
