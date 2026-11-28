// TruePrice hand-in program (Node 22, standard library only).
//
// The site lives in app/ beside this file: plain static files, no build
// step, and the screenshots live in screenshots/. This program gathers both
// into the hand-in directory and asks the vendored make.fun library to
// describe them in dossier.json, which is the summary the entry is graded
// from. It writes the same bytes every time it runs, because it only copies
// files and lets the library compute the dossier from them.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-frontend.ts";

const repoRoot = fileURLToPath(new URL(".", import.meta.url));
const handInDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Start from an empty hand-in directory so a stale file from an earlier
// run can never ride along into the entry.
rmSync(handInDir, { recursive: true, force: true });
mkdirSync(handInDir, { recursive: true });
cpSync(join(repoRoot, "app"), join(handInDir, "app"), { recursive: true });
mkdirSync(join(handInDir, "screenshots"), { recursive: true });
if (existsSync(join(repoRoot, "screenshots"))) {
  cpSync(join(repoRoot, "screenshots"), join(handInDir, "screenshots"), { recursive: true });
}

// The caps below mirror the entry checks' own limits, so a hand-in this
// program accepts is one those checks accept too.
writeFileSync(
  join(handInDir, "dossier.json"),
  buildDossier(handInDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    app_max_files: 993,
    app_max_bytes: 16777216,
  }),
);
