// Hand-in for The Ninth Lantern. Copies the playable game and its
// screenshots into the output folder, then writes the dossier with
// the kit library so the gate can rebuild it byte for byte.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const from = join(root, part);
  if (!existsSync(from)) throw new Error(`missing ${part}/ beside main.ts`);
  cpSync(from, join(out, part), { recursive: true, force: true });
}

const dossier = buildDossier(root, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`ninth-lantern: dossier ${dossier.length} bytes written to ${out}`);
