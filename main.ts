// EMBERVEIL — main.ts: entry build make.fun (Node stdlib saja).
// Menyalin game/ + screenshots/ ke direktori output lalu menulis dossier.json
// via buildDossier dari ./vendor/makefun-game.ts. Deterministik: tanpa timestamp,
// tanpa angka acak — dua kali jalan menghasilkan byte identik.
import { mkdirSync, cpSync, writeFileSync, existsSync } from 'node:fs';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  const gameSrc = new URL('./game', import.meta.url).pathname;
  const shotsSrc = new URL('./screenshots', import.meta.url).pathname;
  if (!existsSync(gameSrc)) throw new Error(`game/ tidak ditemukan di ${gameSrc}`);
  cpSync(gameSrc, `${outputDir}/game`, { recursive: true });
  if (existsSync(shotsSrc)) cpSync(shotsSrc, `${outputDir}/screenshots`, { recursive: true });
  const dossier = buildDossier(outputDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  });
  writeFileSync(`${outputDir}/dossier.json`, dossier);
}

try {
  main();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`DossierError: ${err.message}`);
    process.exit(1);
  }
  throw err;
}
