/**
 * Serveur statique de développement — `npm run dev`.
 *
 * Sans dépendance (ARCHITECTURE.md §2.2) et sans Python : §9.1 cantonne Python au
 * seul build du référentiel. Le dépôt est servi tel quel, comme le fait Netlify —
 * aucune réécriture d'URL, le routage se faisant par fragment (§9).
 */

import { createReadStream, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = join(fileURLToPath(new URL(".", import.meta.url)), "..");
const PORT = Number(process.env.PORT ?? 8080);

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".ico": "image/x-icon",
};

createServer((requete, reponse) => {
  const chemin = decodeURIComponent(new URL(requete.url, "http://localhost").pathname);
  const relatif = normalize(chemin).replace(/^([/\\])+/, "");

  // Aucune sortie de la racine du dépôt.
  if (relatif.split(sep).includes("..")) {
    reponse.writeHead(403).end("403");
    return;
  }

  let cible = join(RACINE, relatif);
  try {
    if (statSync(cible).isDirectory()) cible = join(cible, "index.html");
    statSync(cible);
  } catch {
    reponse.writeHead(404, { "content-type": "text/plain; charset=utf-8" }).end("404");
    return;
  }

  reponse.writeHead(200, {
    "content-type": TYPES[extname(cible)] ?? "application/octet-stream",
    "cache-control": "no-store",
  });
  createReadStream(cible).pipe(reponse);
}).listen(PORT, () => {
  console.log(`Dépôt servi sur http://localhost:${PORT}`);
});
