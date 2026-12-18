// Ember Ledger hand-in program.
// Copies game/ and screenshots/ beside this file into the output directory
// (MAKEFUN_OUTPUT_DIR, or /output in the grader) and writes dossier.json
// with the kit's buildDossier. The output directory itself is never removed:
// only its entries are cleared, so a mounted /output keeps working.
import { buildDossier } from './vendor/makefun-game.ts';
import {
  chmodSync, cpSync, existsSync, mkdirSync, readdirSync, rmSync,
  statSync, writeFileSync
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function clearEntries(dir: string): void {
  if (!existsSync(dir)) return;
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    try { chmodSync(path, 0o755); } catch { /* best effort */ }
    rmSync(path, { recursive: true, force: true });
  }
}

function copyTree(from: string, to: string): void {
  if (!existsSync(from) || !statSync(from).isDirectory()) {
    throw new Error(`missing directory: ${from}`);
  }
  cpSync(from, to, { recursive: true });
}

mkdirSync(out, { recursive: true });
clearEntries(out);
copyTree(join(here, 'game'), join(out, 'game'));
copyTree(join(here, 'screenshots'), join(out, 'screenshots'));

const caps = {
  text_max_bytes: 1572864,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log('ember-ledger: game/, screenshots/ and dossier.json written to ' + out);
