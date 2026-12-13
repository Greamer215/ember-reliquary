// Ember Reliquary hand-in.
//
// The playable deckbuilder lives under game/ as plain static files.
// Running this file stages a copy of that folder, plus the four
// screenshots, into the output directory and then asks the vendored
// make.fun library to describe the staged tree as dossier.json,
// the document the pairwise judge reads.
//
// Local rehearsal:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import {
  cpSync as copyTree,
  existsSync as present,
  mkdirSync as ensureDir,
  writeFileSync as writeText,
} from 'node:fs';
import { join as joinPath } from 'node:path';
import { fileURLToPath as pathOf } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = pathOf(new URL('.', import.meta.url));
const stageDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function stageFolder(name: string): void {
  const from = joinPath(repoRoot, name);
  if (!present(from)) return;
  copyTree(from, joinPath(stageDir, name), { recursive: true });
}

ensureDir(stageDir, { recursive: true });
stageFolder('game');
ensureDir(joinPath(stageDir, 'screenshots'), { recursive: true });
stageFolder('screenshots');

// The caps below mirror what the scorer enforces: a bounded dossier,
// no more than four screenshots of 256 KiB each, and a game folder
// that stays inside its file-count and byte budgets.
const scorerCaps: DossierCaps = {
  text_max_bytes: DOSSIER_MAX_BYTES,
  screenshots: { max: 4, max_bytes: 256 * 1024 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(stageDir, scorerCaps);
  writeText(joinPath(stageDir, 'dossier.json'), dossier);
  console.log(`Ember Reliquary dossier staged in ${stageDir}`);
} catch (problem) {
  if (problem instanceof DossierError) {
    console.error(`dossier refused by the kit library: ${problem.message}`);
    process.exit(1);
  }
  throw problem;
}
