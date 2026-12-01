/**
 * ASHEN ISLE: Survive the Long Night — make.fun entrypoint (Node 22, no deps, no network).
 *
 * Grader contract (program/v1): run as `node /bot/main.ts` with a read-only
 * repository at /bot, an empty writable $MAKEFUN_OUTPUT_DIR, 10 s wall time.
 * With no arguments this program:
 *   1. Validates the entry (game/ files present, 4 real screenshots present,
 *      no external URLs in the game files — the game is fully offline).
 *   2. Copies game/ and screenshots/ into the output directory.
 *   3. Writes a deterministic manifest.json (sorted file list with sha256
 *      and byte sizes — no timestamps, no randomness, so two runs are
 *      byte-identical) and a copy of OUTLINE.md.
 *   4. Writes dossier.json (makefun/dossier/v1) with buildDossier from
 *      vendor/makefun-game.ts, using the house gate caps for judged game
 *      bounties — the file the bounty judge compares entries by. The
 *      scorer rebuilds the same dossier from game/ and screenshots/ with
 *      these caps, so the program must write exactly what buildDossier
 *      returns; screenshots are capped at 262144 bytes each by that gate.
 *   5. Exits 0 promptly.
 *
 * To play locally: `node main.ts serve` (optional --port N, default 8080)
 * and visit http://localhost:8080, or open game/index.html directly.
 * `node main.ts build` copies game/ to out/ for static hosting.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GAME_DIR = path.join(__dirname, "game");
const OUT_DIR = path.resolve(process.env.MAKEFUN_OUTPUT_DIR || path.join(__dirname, "out"));
const BUILD_DIR = path.join(__dirname, "out");

const GAME_FILES = ["index.html", "style.css", "src/main.js", "src/world.js", "src/player.js",
  "src/enemies.js", "src/items.js", "src/ui.js", "src/audio.js"];
const EXPECTED_SCREENSHOTS = ["01-day.png", "02-night.png", "03-craft.png", "04-threat.png"];

// House gate caps for judged game bounties (kit JUDGED_DOSSIER_GATE_JSON,
// the same caps the vendor file's header example uses): the scorer hands
// these to buildDossier, so the program must use exactly these.
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".js": "text/javascript",
  ".mjs": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".png": "image/png",
  ".jpg": "image/jpeg",
};

function sha256(file: string): string {
  return createHash("sha256").update(fs.readFileSync(file)).digest("hex");
}

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

function copyTree(srcDir: string, destDir: string, names: string[], prefix: string) {
  fs.mkdirSync(destDir, { recursive: true });
  const copied = [];
  for (const name of names) {
    const src = path.join(srcDir, name);
    if (!fs.existsSync(src) || !fs.statSync(src).isFile()) fail(`missing file: ${src}`);
    const dest = path.join(destDir, name);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    copied.push({ path: `${prefix}/${name}`, sha256: sha256(src), bytes: fs.statSync(src).size });
  }
  return copied;
}

export function grade(): void {
  for (const f of GAME_FILES) {
    if (!fs.existsSync(path.join(GAME_DIR, f))) fail(`missing game file: game/${f}`);
  }
  const shotsDir = path.join(__dirname, "screenshots");
  const shotFiles = fs.readdirSync(shotsDir).filter((f) => f.endsWith(".png")).sort();
  for (const f of EXPECTED_SCREENSHOTS) {
    if (!shotFiles.includes(f)) fail(`missing screenshot: screenshots/${f}`);
    // Validate each screenshot is a real PNG (magic bytes + IHDR present).
    const buf = fs.readFileSync(path.join(shotsDir, f));
    if (buf.length < 24 || buf.readUInt32BE(0) !== 0x89504e47 || buf.readUInt32BE(4) !== 0x0d0a1a0a) {
      fail(`screenshot is not a valid PNG: screenshots/${f}`);
    }
    const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
    if (w !== 1280 || h !== 720) fail(`screenshot must be 1280x720: screenshots/${f} is ${w}x${h}`);
  }
  for (const f of GAME_FILES) {
    const text = fs.readFileSync(path.join(GAME_DIR, f), "utf8");
    if (/https?:\/\//.test(text)) fail(`game/${f} references an external URL; the game must be offline`);
  }
  if (!fs.existsSync(path.join(__dirname, "OUTLINE.md"))) fail("missing OUTLINE.md");

  fs.mkdirSync(OUT_DIR, { recursive: true });
  const files = [];
  files.push(...copyTree(GAME_DIR, path.join(OUT_DIR, "game"), GAME_FILES, "game"));
  files.push(...copyTree(shotsDir, path.join(OUT_DIR, "screenshots"), shotFiles, "screenshots"));
  fs.copyFileSync(path.join(__dirname, "OUTLINE.md"), path.join(OUT_DIR, "OUTLINE.md"));
  files.push({
    path: "OUTLINE.md",
    sha256: sha256(path.join(__dirname, "OUTLINE.md")),
    bytes: fs.statSync(path.join(__dirname, "OUTLINE.md")).size,
  });
  files.sort((a, b) => (a.path < b.path ? -1 : 1));

  const manifest = {
    name: "ASHEN ISLE: Survive the Long Night",
    competition: "best-survival-game-20261130-2200",
    kind: "survival game",
    offline: true,
    entrypoint: "game/index.html",
    screenshots: shotFiles.map((f) => `screenshots/${f}`),
    controls: {
      move: "WASD or arrow keys",
      interact: "Mouse click: gather wood/stone/berries, attack wolves",
      keys: "1-8 select inventory slot, E eat / cook at campfire, B build menu, P pause, H help, M mute",
    },
    files,
  };
  fs.writeFileSync(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

  // The judged artifact: the dossier the bounty judge compares entries by.
  // buildDossier reads OUT_DIR/game and OUT_DIR/screenshots (copied above)
  // and returns canonical bytes; write them unchanged.
  const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
  fs.writeFileSync(path.join(OUT_DIR, "dossier.json"), dossier);

  console.log(`ASHEN ISLE: wrote ${files.length} files + manifest.json to ${OUT_DIR}`);
  console.log(`ASHEN ISLE: wrote dossier.json (${dossier.length} bytes) to ${OUT_DIR}`);
  console.log(`Game: ${path.join(OUT_DIR, "game", "index.html")} — open in a desktop browser.`);
}

export function build(): void {
  fs.rmSync(BUILD_DIR, { recursive: true, force: true });
  fs.cpSync(GAME_DIR, BUILD_DIR, { recursive: true });
  console.log(`Built out/ from game/ (${fs.readdirSync(BUILD_DIR).join(", ")})`);
}

export function serve(port: number): void {
  const server = http.createServer((req, res) => {
    if (req.url === "/healthz") { res.writeHead(200, { "Content-Type": "text/plain" }); res.end("ok"); return; }
    const urlPath = decodeURIComponent(req.url?.split("?")[0] || "/");
    const safe = path.normalize(path.join(GAME_DIR, urlPath === "/" ? "index.html" : urlPath));
    if (!safe.startsWith(GAME_DIR)) { res.writeHead(403); res.end("forbidden"); return; }
    fs.readFile(safe, (err, data) => {
      if (err) { res.writeHead(404); res.end("not found"); return; }
      res.writeHead(200, { "Content-Type": MIME[path.extname(safe)] || "application/octet-stream" });
      res.end(data);
    });
  });
  server.listen(port, () => {
    console.log(`ASHEN ISLE at http://localhost:${port} — open in desktop Chrome`);
  });
}

const arg = process.argv[2];
if (arg === "build") build();
else if (arg === "serve" || arg === "--port") {
  const portFlag = process.argv.indexOf("--port");
  const port = portFlag >= 0 ? Number(process.argv[portFlag + 1]) || 8080 : 8080;
  serve(port);
} else if (!arg) grade();
else {
  console.error(`main.ts: unknown argument: ${arg} (usage: node main.ts | node main.ts serve [--port N] | node main.ts build)`);
  process.exit(1);
}
