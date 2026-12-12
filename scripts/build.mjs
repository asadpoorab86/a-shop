/* A-Shop static build for Arianet Git deploy (Node stdlib only, no deps).
   Copies the site files that GitHub Pages serves from the repo root into
   dist/, which is the output folder Arianet publishes. The repo root layout
   is unchanged, so GitHub Pages keeps working exactly as before. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const dist = path.join(root, "dist");

const entries = ["index.html", "404.html", "css", "js", "assets"];

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const entry of entries) {
  const src = path.join(root, entry);
  if (!fs.existsSync(src)) {
    console.error(`build: missing required entry: ${entry}`);
    process.exit(1);
  }
  fs.cpSync(src, path.join(dist, entry), { recursive: true });
  console.log(`build: copied ${entry} -> dist/${entry}`);
}

console.log("build: done (dist/ ready for Arianet; repo root unchanged for GitHub Pages)");
