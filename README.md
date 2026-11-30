# EMBERVEIL — Survival of the Last Lantern-Keeper

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Unknown77777777777/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Unknown77777777777/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

Owner: **Unknown77777777777**

Lembah Vesper ditelan kegelapan hidup bernama The Veil. Kamu penjaga lentera
terakhir. **Cahaya adalah segalanya** — resource, senjata, dan dinding.
Siang kumpulkan Solar Shard, senja craft dan bangun lentera, malam bertahan
dari Umbra yang mengintai di tepi cahaya. Jaga Heart-Lantern tetap menyala:
kalau padam, semuanya berakhir.

## Cara main

- **WASD / Panah** — gerak
- **Klik** — gather resource / serang musuh (jangkauan 90px)
- **E** — interact / pickup objek terdekat
- **Spasi** — Light Burst, ledakan cahaya area (1 Solar Shard, cooldown 2 dtk)
- **1–4** — craft: Lantern Post, Bright Torch, Ward Ring, Solar Prism
- **M** — mute/unmute suara, **P / Esc** — pause, **R** — main lagi (setelah game over)

Satu hari = 4 menit (Siang 120 dtk, Senja 60 dtk, Malam 60 dtk). Malam makin
brutal tiap hari. Skor = hari bertahan + shard terkumpul. Tidak ada layar
menang — bertahanlah selama mungkin.

## Jalankan lokal

```sh
node serve.ts
# buka http://localhost:8080/game/index.html
```

Game murni HTML + ES module, tanpa build step, tanpa asset eksternal, tanpa
network request. Seed deterministik: `?seed=N` (default 1). Staging
screenshot: `?shot=day|dusk|night`.

## Build dossier

```sh
MAKEFUN_OUTPUT_DIR=/tmp/ember-out node main.ts
```
