#!/usr/bin/env node
/**
 * Runner du cycle de chantier — pilote le CLI `claude`, zéro dépendance npm.
 *
 * Différence avec le runner de Vision : ici l'état n'est pas une liste plate de
 * tickets dans un fichier édité à la main. C'est la machine à états de
 * `docs/suivi/PROTOCOLE.md` §2 :
 *
 *   à faire ──/decoupe──> découpé ──/ticket──> en cours ──> à vérifier ──/cloture──> fait
 *                                        └──> bloqué (prime sur tout)
 *
 * Le runner recalcule cet état lui-même (fiches de `docs/suivi/chantiers/`),
 * choisit la cible, et lance l'une des trois actions. `ETAT.md` et
 * `docs/JOURNAL.md` sont **générés** : le runner ne les écrit jamais, et vérifie
 * après chaque action que `npm run etat` / `npm run journal` sortent à `0` —
 * c'est ce qui attrape une édition à la main (générateurs déterministes, §6).
 *
 * Les trois points de décision de PROTOCOLE.md §5 sont configurés ici :
 *   D1 arbitrage des constats → report par défaut, blocage si une règle manque
 *   D2 validation du plan     → phase PLAN puis phase EXEC qui écrit la fiche
 *   D3 commit                 → un commit par ticket, jamais de push
 *
 * Usage :
 *   node run-cycle.mjs [config.json] [--only 5a-3] [--chantier 5a]
 *                      [--action decoupe|ticket|cloture] [--yes] [--dry-run]
 *                      [--deps] [--etat] [--questions]
 *                      [--reprendre 1-4 --motif "…"]
 */

import { spawn, spawnSync, execSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";

// ------------------------------------------------------------------ config

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const val = (n) => (flag(n) ? args[args.indexOf(n) + 1] : null);

const configPath = args.find((a) => !a.startsWith("--")) ?? "config.json";
const only = val("--only"); // un ticket précis : 5a-3
const forcedChantier = val("--chantier"); // se limiter à un chantier
const forcedAction = val("--action"); // forcer decoupe | ticket | cloture
const reprendre = val("--reprendre"); // repasser un ticket bloqué à « à faire »
const motifReprise = val("--motif"); // la raison de cette reprise, obligatoire
const autoConfirm = flag("--yes");
const dryRun = flag("--dry-run");
const showDeps = flag("--deps");
const showEtat = flag("--etat");
const showQuestions = flag("--questions");
const verifierCommit = flag("--verifier") ? val("--verifier") ?? "HEAD~1" : null;
const showDette = flag("--dette");

const cfg = JSON.parse(readFileSync(configPath, "utf8"));
const repo = path.resolve(cfg.repo);
const etatPath = path.join(repo, cfg.etatFile ?? "docs/suivi/ETAT.md");
const chantiersDir = path.join(repo, cfg.chantiersDir ?? "docs/suivi/chantiers");
const journalDir = path.join(repo, cfg.journalDir ?? "docs/suivi/journal");
const journalIndex = cfg.journalIndex ?? "docs/JOURNAL.md";
const logDir = path.join(repo, cfg.logDir ?? ".ticket-logs");

const execMode = cfg.executionMode ?? "acceptEdits";
const freshExec = cfg.freshExecSession ?? true;
const maxRetries = cfg.maxRateLimitRetries ?? 8;
const fallbackWaitMs = (cfg.fallbackWaitMinutes ?? 25) * 60_000;
const maxActions = cfg.maxActionsPerRun ?? 0;
const stopAtChantierEnd = cfg.stopAtChantierEnd ?? true;
const autoArbitrate = cfg.autoArbitrate ?? true;
const arbiterModel = cfg.arbiterModel ?? "sonnet";
const lancerTests = cfg.verifierTests ?? true;
const seuilJournal = cfg.journalSeuilAlerte ?? 170;
const politiqueConstats = cfg.politiqueConstats ?? "reporter";
const deps = cfg.dependances ?? {};

const expandHome = (p) =>
  p?.startsWith("~") ? path.join(process.env.HOME ?? "", p.slice(1)) : p;
const claudeConfigDir = expandHome(cfg.claudeConfigDir) ?? null;
const claudeBin = cfg.claudeBin ?? "claude";
const lectureSeule =
  showDeps || showEtat || showQuestions || showDette || dryRun || Boolean(verifierCommit);
if (claudeConfigDir && !existsSync(claudeConfigDir) && !lectureSeule) {
  throw new Error(
    `claudeConfigDir introuvable : ${claudeConfigDir}\n` +
      `Vérifie le chemin (ex. ~/.claude-pro) et que tu t'es déjà connecté avec ce compte.`
  );
}
/**
 * Jeton OAuth longue durée (`claude setup-token`). Sur macOS, `CLAUDE_CONFIG_DIR`
 * ne déplace pas les identifiants : ils vivent dans le trousseau, où il n'y a
 * qu'une entrée par utilisateur. Deux comptes se délogent donc l'un l'autre. Un
 * jeton par profil supprime le conflit et survit à un `/login` fait ailleurs.
 */
const tokenFile = expandHome(cfg.claudeOauthTokenFile);
let oauthToken = cfg.claudeOauthToken ?? null;
if (tokenFile) {
  if (!existsSync(tokenFile)) {
    throw new Error(
      `claudeOauthTokenFile introuvable : ${tokenFile}\n` +
        `Génère-le avec :  CLAUDE_CONFIG_DIR=${claudeConfigDir ?? "~/.claude"} claude setup-token\n` +
        `puis colle la sortie dans ce fichier (chmod 600).`
    );
  }
  oauthToken = readFileSync(tokenFile, "utf8").trim();
}

/** L'environnement passé au CLI. Un seul endroit, pour ne pas diverger. */
function envClaude() {
  const env = { ...process.env, TICKET_RUNNER: "1" };
  if (claudeConfigDir) env.CLAUDE_CONFIG_DIR = claudeConfigDir;
  if (oauthToken) env.CLAUDE_CODE_OAUTH_TOKEN = oauthToken;
  return env;
}

const allowed = cfg.allowedTools ?? [];
const maxTurns = cfg.maxTurns ?? 0;
const denied = cfg.disallowedTools ?? [
  "Bash(git push *)",
  "Bash(git reset --hard *)",
  "Bash(git rebase *)",
  "Bash(rm -rf *)",
];
mkdirSync(logDir, { recursive: true });
const answersLog = path.join(logDir, "answers.jsonl");
const logDirRelatif = path.relative(repo, logDir);
const logDansDepot = !logDirRelatif.startsWith("..") && !path.isAbsolute(logDirRelatif);

// ------------------------------------------------------------------ utils

const git = (c) => execSync(`git ${c}`, { cwd: repo, encoding: "utf8" }).trim();

/**
 * `git status` en excluant les fichiers du runner : sans cela, le premier log
 * écrit salit l'arbre et toutes les actions suivantes échouent au démarrage.
 * Idéalement `logDir` est dans `.gitignore` — le preflight le vérifie — mais on
 * ne dépend pas de cette hygiène pour tourner.
 */
const arbreSale = () => {
  // Surtout pas `git()` ici : son `.trim()` mange l'espace initial de la
  // première ligne (« M chemin ») et décale le découpage — le filtre ne marchait
  // alors que par hasard, quand la première ligne était un fichier non suivi.
  const brut = execSync("git status --porcelain", { cwd: repo, encoding: "utf8" });
  return brut
    .split("\n")
    .filter((l) => {
      if (!l.trim()) return false;
      const chemin = l.replace(/^.{2}\s/, "").replace(/^"|"$/g, "");
      return !(logDansDepot && chemin.startsWith(logDirRelatif));
    })
    .join("\n");
};
const gitSafe = (c, fallback = "") => {
  try {
    return git(c);
  } catch {
    return fallback;
  }
};

/** Commande shell dans le dépôt : rend le code de sortie au lieu de jeter. */
function sh(cmd) {
  try {
    const out = execSync(cmd, {
      cwd: repo,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
    return { code: 0, out };
  } catch (e) {
    return { code: e.status ?? 1, out: `${e.stdout ?? ""}${e.stderr ?? ""}` };
  }
}

// Anti-veille : sur macOS, une assertion caffeinate liée au PID du script. Plus
// besoin d'y penser au lancement — et surtout, la veille pendant une attente de
// quota coupait la session au réveil. `-w` la relâche quand le script meurt.
let caffeine = null;
if (process.platform === "darwin" && (cfg.preventSleep ?? true)) {
  try {
    caffeine = spawn("caffeinate", ["-dimsu", "-w", String(process.pid)], { stdio: "ignore" });
    caffeine.unref();
  } catch {
    console.log("⚠ caffeinate indisponible : la machine peut s'endormir pendant les attentes.");
  }
}
const releaseCaffeine = () => {
  try {
    caffeine?.kill();
  } catch {}
};
process.on("exit", releaseCaffeine);
process.on("SIGINT", () => {
  releaseCaffeine();
  process.exit(130);
});

const stamp = () => new Date().toISOString().replace("T", " ").slice(0, 19);
const hhmm = () => new Date().toLocaleTimeString("fr-FR", { hour12: false });
const say = (msg) => console.log(`[${hhmm()}] ${msg}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const sansAccent = (s) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

async function confirm(q) {
  if (autoConfirm) return true;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const a = (await rl.question(`${q} [o/N] `)).trim().toLowerCase();
  rl.close();
  return a === "o" || a === "y";
}

// -------------------------------------------------------------- lecture ETAT

/**
 * `ETAT.md` est un fichier **généré**. On n'en tire qu'une chose : la liste
 * ordonnée des chantiers et leur libellé — la même que `ROADMAP.md` §2.
 * L'état, lui, est recalculé depuis les fiches : c'est la source de vérité,
 * et cela évite de croire un index périmé.
 */
function lireChantiers() {
  if (!existsSync(etatPath)) throw new Error(`ETAT.md introuvable : ${etatPath}`);
  const raw = readFileSync(etatPath, "utf8");
  const chantiers = [];
  for (const line of raw.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = line.split("|").map((s) => s.trim());
    while (cells.length && cells[0] === "") cells.shift();
    while (cells.length && cells[cells.length - 1] === "") cells.pop();
    if (cells.length < 3) continue;
    const m = cells[0].match(/^\*{0,2}([0-9]+[a-z]*)\*{0,2}\s*[—–-]\s*(.+?)\*{0,2}$/);
    if (!m) continue;
    chantiers.push({ id: m[1], titre: m[2].trim(), etatIndex: cells[2] });
  }
  if (!chantiers.length) {
    throw new Error(
      `Aucun chantier lu dans ${path.relative(repo, etatPath)} : le tableau attendu est ` +
        `« | 5a — Accueil et création | — | à faire | — | ».`
    );
  }
  return chantiers;
}

// ------------------------------------------------------------- lecture fiche

const ETATS_TICKET = ["à faire", "en cours", "fait", "bloqué"];

function normaliserEtatTicket(brut) {
  const s = sansAccent(String(brut).replace(/\*/g, "").trim());
  if (!s) return null;
  if (s.startsWith("bloqu")) return "bloqué";
  if (s.startsWith("en cours")) return "en cours";
  if (s === "fait") return "fait";
  if (s === "a faire") return "à faire";
  return null;
}

/** Fiches d'un chantier : `lot-<id>-<slug>.md`. Deux fiches = invariant §7.3 cassé. */
function fichiersDeFiche(id) {
  if (!existsSync(chantiersDir)) return [];
  const re = new RegExp(`^lot-${id}(-[^/]*)?\\.md$`, "i");
  return readdirSync(chantiersDir)
    .filter((f) => re.test(f))
    .map((f) => path.join(chantiersDir, f))
    .sort();
}

function lireFiche(id) {
  const fichiers = fichiersDeFiche(id);
  if (!fichiers.length) return null;
  if (fichiers.length > 1) {
    return {
      chemin: fichiers[0],
      doublons: fichiers.map((f) => path.relative(repo, f)),
      tickets: [],
      critereVerifie: false,
      erreur: "deux fiches pour le même chantier (PROTOCOLE.md §7.3)",
    };
  }
  const chemin = fichiers[0];
  const raw = readFileSync(chemin, "utf8");

  const critereVerifie = /crit[eè]re\s+v[ée]rifi[ée]\s*:?\s*\*{0,2}\s*oui/i.test(raw);
  const tickets = [];
  const anomalies = [];

  for (const line of raw.split("\n")) {
    if (!line.trim().startsWith("|")) continue;
    const cells = cellulesDeLigne(line);
    if (cells.length < 5) continue;
    const m = cells[0].match(/^\*{0,2}([0-9]+[a-z]*-\d+)\*{0,2}$/);
    if (!m) continue;

    const etat = normaliserEtatTicket(cells[4]);
    if (!etat) {
      anomalies.push(`état inconnu « ${cells[4]} » sur ${m[1]} (attendu : ${ETATS_TICKET.join(", ")})`);
      continue;
    }
    if (!cells[2]) anomalies.push(`${m[1]} : colonne « Lire » vide — « — » est une réponse, le vide n'en est pas une`);
    if (!cells[3]) anomalies.push(`${m[1]} : colonne « Règle » vide — idem`);
    tickets.push({
      id: m[1],
      libelle: cells[1],
      lire: cells[2],
      regle: cells[3],
      etat,
      remarque: cells[5] ?? "",
      ligne: line.trim(),
    });
  }
  return { chemin, raw, tickets, critereVerifie, anomalies, doublons: null };
}

/** Découpage d'une ligne de tableau Markdown — partagé par la lecture et la reprise. */
function cellulesDeLigne(line) {
  const cells = line.split("|").map((s) => s.trim());
  while (cells.length && cells[0] === "") cells.shift();
  while (cells.length && cells[cells.length - 1] === "") cells.pop();
  return cells;
}

/** PROTOCOLE.md §2 — le premier qui s'applique gagne. Jamais écrit, toujours dérivé. */
function etatChantier(fiche) {
  if (!fiche || fiche.erreur) return fiche?.erreur ? "invalide" : "à faire";
  if (!fiche.tickets.length) return "à faire";
  if (fiche.tickets.some((t) => t.etat === "bloqué")) return "bloqué";
  if (fiche.tickets.every((t) => t.etat === "fait")) {
    return fiche.critereVerifie ? "fait" : "à vérifier";
  }
  if (fiche.tickets.some((t) => t.etat === "fait" || t.etat === "en cours")) return "en cours";
  return "découpé";
}

/** Photographie complète du dépôt : un objet par chantier. */
function etatComplet() {
  return lireChantiers().map((c) => {
    const fiche = lireFiche(c.id);
    return { ...c, fiche, etat: etatChantier(fiche) };
  });
}

/** Empreinte : sert à détecter qu'une action n'a rien fait avancer. */
function empreinte(s) {
  return JSON.stringify(
    s.map((c) => [c.id, c.etat, (c.fiche?.tickets ?? []).map((t) => `${t.id}:${t.etat}`)])
  );
}

// -------------------------------------------------------------- dépendances

/**
 * Le point non outillé de PROTOCOLE.md §8 : rien dans le dépôt ne vérifie
 * l'ordre des chantiers. Un automate doit donc le coder explicitement — c'est
 * `dependances` dans config.json, à relire contre `ROADMAP.md` §3.
 */
function verifierGrapheDependances(s) {
  const connus = new Set(s.map((c) => c.id));
  const manquants = s.filter((c) => !(c.id in deps)).map((c) => c.id);
  if (manquants.length) {
    throw new Error(
      `Chantiers absents de « dependances » dans ${configPath} : ${manquants.join(", ")}.\n` +
        `Le runner refuse de choisir une cible sans connaître l'ordre (ROADMAP.md §3).`
    );
  }
  for (const [id, liste] of Object.entries(deps)) {
    for (const d of liste) {
      if (!connus.has(d)) {
        throw new Error(`Dépendance inconnue : « ${id} » dépend de « ${d} », absent d'ETAT.md.`);
      }
    }
  }
}

const depsSatisfaites = (id, s) =>
  (deps[id] ?? []).every((d) => s.find((c) => c.id === d)?.etat === "fait");

const depsManquantes = (id, s) =>
  (deps[id] ?? []).filter((d) => s.find((c) => c.id === d)?.etat !== "fait");

// ------------------------------------------------------------- choix de cible

/**
 * Ordre de balayage = ordre d'ETAT.md (donc de ROADMAP.md §2).
 * Le premier chantier prêt et non `fait` donne l'action :
 *   à faire → decoupe · découpé/en cours → ticket · à vérifier → cloture
 * Un chantier `bloqué` n'arrête pas le run : on passe au suivant (§1).
 */
function choisirCible(s, ecartes = new Set()) {
  const bloques = [];
  const enAttente = [];

  for (const c of s) {
    if (forcedChantier && c.id !== forcedChantier) continue;
    if (c.etat === "fait") continue;
    // Écarté pour la durée du run : un blocage n'a pas pu être consigné dans une
    // fiche (étape 0, aucune fiche n'existe encore). Sans cela, le runner le
    // reprendrait indéfiniment.
    if (ecartes.has(c.id)) {
      bloques.push(`${c.id} (écarté ce run — voir le log)`);
      continue;
    }
    if (c.etat === "invalide") {
      return { erreur: `Chantier ${c.id} : ${c.fiche.erreur} → ${c.fiche.doublons.join(", ")}` };
    }
    if (c.etat === "bloqué") {
      const t = c.fiche.tickets.find((x) => x.etat === "bloqué");
      bloques.push(`${c.id} (ticket ${t?.id} : ${t?.remarque || "motif non écrit"})`);
      continue;
    }
    if (!depsSatisfaites(c.id, s)) {
      enAttente.push(`${c.id} ← attend ${depsManquantes(c.id, s).join(", ")}`);
      continue;
    }

    if (c.etat === "à vérifier") return { chantier: c, action: "cloture", bloques, enAttente };
    if (c.etat === "à faire") return { chantier: c, action: "decoupe", bloques, enAttente };

    // découpé | en cours → un ticket, et un seul
    const ticket =
      c.fiche.tickets.find((t) => t.etat === "en cours") ??
      c.fiche.tickets.find((t) => t.etat === "à faire");
    if (!ticket) {
      return { erreur: `Chantier ${c.id} en état « ${c.etat} » sans ticket à prendre.` };
    }
    return { chantier: c, action: "ticket", ticket, bloques, enAttente };
  }
  return { bloques, enAttente };
}

// ------------------------------------------------- reprise d'un ticket bloqué

/**
 * Le chemin de retour d'un blocage. Un ticket `bloqué` gèle tout son chantier
 * (`etatChantier`, PROTOCOLE.md §2) et, par le graphe de dépendances, tout ce
 * qui le suit : c'est voulu — la règle n°1 interdit de trancher à la place de la
 * documentation. Mais rien ne relevait le ticket une fois l'arbitrage rendu, et
 * la fiche se corrigeait à la main.
 *
 * Cette commande ne débloque rien d'elle-même : elle constate qu'un humain a
 * tranché, écrit sa raison dans la fiche, et repasse le ticket à `à faire`.
 * Aucun appel au modèle, aucun commit — le diff est relu par celui qui l'a
 * demandé.
 */
function reprendreTicket(id, s) {
  const refus = (msg) => {
    console.error(`\n✗ ${msg}`);
    process.exitCode = 1;
  };

  const chantier = s.find((c) => (c.fiche?.tickets ?? []).some((t) => t.id === id));
  if (!chantier) {
    return refus(
      `Ticket inconnu : ${id} — aucune fiche de ${path.relative(repo, chantiersDir)} ne le porte.`
    );
  }
  const ticket = chantier.fiche.tickets.find((t) => t.id === id);
  if (ticket.etat !== "bloqué") {
    return refus(`${id} est « ${ticket.etat} », pas « bloqué » — rien à reprendre.`);
  }
  if (!motifReprise?.trim()) {
    return refus(
      `--motif manquant. La raison de la reprise s'écrit : c'est elle qui dira, plus tard, ce\n` +
        `  qui a été tranché et où. Exemple :\n` +
        `  --reprendre ${id} --motif "arbitrage ARCHITECTURE.md §5.2 : …"`
    );
  }
  if (!chantier.fiche.raw.includes(ticket.ligne)) {
    return refus(`Ligne du ticket ${id} introuvable dans ${path.relative(repo, chantier.fiche.chemin)}.`);
  }
  const sale = arbreSale();
  if (sale) {
    console.log(`⚠ arbre git non propre avant la reprise :\n${sale}`);
  }

  const d = new Date();
  const jour = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
  const note = `**Repris le ${jour} :** ${motifReprise.trim()}`;

  const cells = cellulesDeLigne(ticket.ligne);
  cells[4] = "à faire";
  const remarque = cells[5] ?? "";
  // Le motif du blocage ne peut pas rester en `Remarque` : il serait faux dès la
  // ligne suivante. Il est remplacé, pas effacé — le constat du journal, lui,
  // reste `ouvert` : seul l'humain le clôt.
  cells[5] = /\*\*Bloqué\s*:\*\*/.test(remarque)
    ? remarque.replace(/\*\*Bloqué\s*:\*\*[\s\S]*$/, note)
    : `${remarque} ${note}`.trim();

  writeFileSync(
    chantier.fiche.chemin,
    chantier.fiche.raw.replace(ticket.ligne, `| ${cells.join(" | ")} |`),
    "utf8"
  );
  console.log(`\n✓ ${id} : bloqué → à faire dans ${path.relative(repo, chantier.fiche.chemin)}`);
  console.log(`  ${note}`);

  const ecrit = sh("npm run etat -- --ecrire");
  if (ecrit.code !== 0) {
    return refus(`\`npm run etat -- --ecrire\` sort à ${ecrit.code} :\n${ecrit.out.slice(-1200)}`);
  }
  const controle = sh("npm run etat");
  if (controle.code !== 0) {
    return refus(`\`npm run etat\` sort à ${controle.code} :\n${controle.out.slice(-1200)}`);
  }

  const apres = etatComplet();
  afficherEtat(apres);
  const cible = choisirCible(apres);
  console.log(
    `\nProchaine action : ${
      cible.chantier
        ? `${cible.action} sur ${cible.chantier.id}${cible.ticket ? ` / ${cible.ticket.id}` : ""}`
        : "aucune"
    }`
  );
  console.log(`\n${git("diff --stat")}`);
  console.log(
    `À relire, puis à commiter toi-même :\n` +
      `  git add ${path.relative(repo, chantier.fiche.chemin)} ${cfg.etatFile ?? "docs/suivi/ETAT.md"}\n` +
      `  git commit -m "${chantier.id} — reprise du ticket ${id}"`
  );
}

// ------------------------------------------------------------------ limites

/**
 * Heure de reprise, à partir du message de limite. Formes rencontrées :
 *   "Claude AI usage limit reached|1749924000"                (epoch)
 *   "You've hit your session limit · resets 1pm (Europe/Paris)"
 */
function parseResetAt(text = "") {
  const epoch = text.match(/limit reached\s*\|\s*(\d{10,13})/i);
  if (epoch) {
    const n = Number(epoch[1]);
    return n > 1e12 ? n : n * 1000;
  }
  const clock = text.match(/reset(?:s|ted)?\s+(?:at\s+)?(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i);
  if (!clock) return null;

  let hour = Number(clock[1]);
  const min = Number(clock[2] ?? 0);
  const mer = clock[3]?.toLowerCase();
  if (mer === "pm" && hour < 12) hour += 12;
  if (mer === "am" && hour === 12) hour = 0;

  const tz = text.match(/\(([A-Za-z]+\/[A-Za-z_]+)\)/)?.[1] ?? null;
  if (!tz) {
    const t = new Date();
    t.setHours(hour, min, 0, 0);
    if (t.getTime() <= Date.now()) t.setDate(t.getDate() + 1);
    return t.getTime();
  }
  const f = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hour12: false,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
  const now = new Date();
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, Number(x.value)]));
  const offset =
    Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - now.getTime();
  let target = Date.UTC(p.year, p.month - 1, p.day, hour, min, 0) - offset;
  if (target <= now.getTime()) target += 24 * 3600_000;
  return target;
}

/**
 * Plafond dur : dépense mensuelle, crédits épuisés, compte suspendu. Aucune
 * attente ne le lèvera — attendre seize fois trente minutes ne ferait que
 * perdre la nuit.
 */
const isHardLimit = (t = "") =>
  /monthly spend limit|spend limit|credit balance|insufficient credit|raise it at|upgrade your plan|billing/i.test(
    t
  );

/** Coupure technique (veille, réseau, socket) : à réessayer, pas à abandonner. */
const isTransient = (t = "") =>
  /went to sleep|computer went|network|fetch failed|socket hang up|ECONNRESET|ETIMEDOUT|EPIPE|terminated|Connection error|stream (?:closed|error)/i.test(
    t
  );

const isUsageLimit = (t = "") =>
  /usage limit reached|session limit|hit your .*limit|rate.?limit|limite d'utilisation|quota|limit .*resets/i.test(
    t
  );

async function waitUntil(ts, reason) {
  const total = Math.max(ts - Date.now(), 0) + 90_000;
  console.log(`\n⏸  ${reason}`);
  console.log(
    `   reprise vers ${new Date(Date.now() + total).toLocaleTimeString()} ` +
      `(${Math.round(total / 60000)} min)`
  );
  const end = Date.now() + total;
  while (Date.now() < end) {
    process.stdout.write(`\r   attente… ${Math.ceil((end - Date.now()) / 60000)} min   `);
    await sleep(Math.min(60_000, end - Date.now()));
  }
  process.stdout.write("\r   reprise.                    \n");
}

// ------------------------------------------------------------ appel claude

function runClaude({ prompt, mode, resumeId, label, model, quiet }) {
  const argv = [
    "-p",
    prompt,
    "--permission-mode",
    mode,
    "--output-format",
    "stream-json",
    "--verbose",
  ];
  if (resumeId) argv.push("--resume", resumeId);
  for (const d of denied) argv.push("--disallowedTools", d);
  for (const a of allowed) argv.push("--allowedTools", a);
  if (maxTurns) argv.push("--max-turns", String(maxTurns));
  if (model ?? cfg.model) argv.push("--model", model ?? cfg.model);

  return new Promise((resolve) => {
    const out = {
      outcome: "error",
      tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
      sessionId: resumeId,
      text: "",
      costUsd: 0,
      numTurns: 0,
      raw: "",
    };
    const env = envClaude(); // TICKET_RUNNER=1 active le hook d'auto-réponse
    const child = spawn(claudeBin, argv, { cwd: repo, stdio: ["ignore", "pipe", "pipe"], env });
    let buf = "";

    child.stdout.on("data", (chunk) => {
      buf += chunk.toString();
      const lines = buf.split("\n");
      buf = lines.pop() ?? "";
      for (const line of lines) {
        if (!line.trim()) continue;
        let msg;
        try {
          msg = JSON.parse(line);
        } catch {
          continue;
        }

        if (msg.type === "system" && msg.subtype === "init") out.sessionId = msg.session_id;
        if (msg.type === "system" && msg.subtype === "api_retry") {
          console.log(
            `   ↻ retry API (${msg.error}) ${msg.attempt}/${msg.max_retries} ` +
              `dans ${Math.round((msg.retry_delay_ms ?? 0) / 1000)}s`
          );
        }

        if (msg.type === "assistant") {
          for (const b of msg.message?.content ?? []) {
            if (
              b.type === "text" &&
              /requires approval|needs? approval|permission to run|not permitted to run/i.test(b.text)
            ) {
              out.permissionBlocked = true;
            }
            if (b.type === "text" && b.text.trim() && !quiet) {
              say(`  · ${b.text.trim().slice(0, 150).replace(/\s+/g, " ")}`);
            }
            if (b.type === "tool_use" && b.name === "Bash") {
              const c = (b.input?.command ?? "").slice(0, 90);
              if (/^(git (add|commit)|npm (test|run))/.test(c)) say(`  $ ${c}`);
            }
          }
        }

        if (msg.type === "result") {
          const u = msg.usage ?? {};
          out.tokens.input += u.input_tokens ?? 0;
          out.tokens.output += u.output_tokens ?? 0;
          out.tokens.cacheRead += u.cache_read_input_tokens ?? 0;
          out.tokens.cacheWrite += u.cache_creation_input_tokens ?? 0;
          out.numTurns += msg.num_turns ?? 0;
          out.costUsd += msg.total_cost_usd ?? 0;
          out.text = msg.result ?? "";
          const t = `${msg.result ?? ""} ${msg.subtype ?? ""}`;
          out.raw = t;
          if (msg.is_error && isHardLimit(t)) out.outcome = "hard_limit";
          else if (msg.is_error && isUsageLimit(t)) out.outcome = "rate_limited";
          else if (msg.is_error && isTransient(t)) out.outcome = "transient";
          else if (msg.is_error) out.outcome = "error";
          else out.outcome = "done";
        }
      }
    });

    let stderr = "";
    child.stderr.on("data", (c) => (stderr += c.toString()));
    child.on("close", (code) => {
      // Le CLI sort en code non nul même sur une coupure technique ou une limite
      // d'usage : ne JAMAIS écraser un diagnostic déjà posé, sinon la reprise
      // automatique ne se déclenche pas et le run s'arrête pour rien.
      const dejaClasse = ["rate_limited", "transient", "hard_limit", "done"].includes(out.outcome);
      if (!dejaClasse && isHardLimit(stderr)) {
        out.outcome = "hard_limit";
        out.raw = stderr;
      } else if (!dejaClasse && isUsageLimit(stderr)) {
        out.outcome = "rate_limited";
        out.raw = stderr;
      } else if (!dejaClasse && isTransient(stderr)) {
        out.outcome = "transient";
        out.raw = stderr;
      } else if (!dejaClasse && code !== 0) {
        out.outcome = "error";
        out.raw ||= stderr || `${label} : sortie code ${code}`;
      }
      resolve(out);
    });
  });
}

const DEFAULT_RESUME =
  "Reprends {{CIBLE}} là où tu t'étais arrêté : la session précédente a été coupée par une " +
  "limite d'usage, pas par une erreur. Commence par `git status` et `git diff`, ne refais pas " +
  "ce qui est déjà fait, et termine le protocole.";

/** Enveloppe une phase avec attente + reprise sur limite d'usage. */
async function runPhase({ prompt, mode, resumeId, label, log }) {
  let currentPrompt = prompt;
  let currentResume = resumeId;
  let transientLeft = cfg.maxTransientRetries ?? 5;

  const promptDeReprise = () =>
    remplir(cfg.resumeTemplate ?? DEFAULT_RESUME, {
      ...(log.vars ?? {}),
      CIBLE: log.cible,
      JOURNAL_INDEX: journalIndex,
    });

  for (let i = 0; i <= maxRetries; i++) {
    say(`▸ ${label}${i ? ` (reprise ${i})` : ""} — mode ${mode}`);
    const r = await runClaude({ prompt: currentPrompt, mode, resumeId: currentResume, label });
    log.costUsd += r.costUsd;
    log.numTurns += r.numTurns;
    for (const k of Object.keys(log.tokens)) log.tokens[k] += r.tokens?.[k] ?? 0;
    if (r.sessionId && !log.sessionIds.includes(r.sessionId)) log.sessionIds.push(r.sessionId);
    if (r.permissionBlocked) log.permissionBlocked = true;

    // Plafond de dépense : attendre est inutile, et seize attentes de trente
    // minutes coûteraient la nuit entière pour rien.
    if (r.outcome === "hard_limit") {
      say("  ✗ plafond de dépense atteint sur ce compte — aucune attente ne le lèvera.");
      say(`    ${(r.text ?? r.raw ?? "").slice(0, 160).trim()}`);
      log.hardLimit = true;
      return { ...r, outcome: "error" };
    }

    // Coupure technique : réseau, socket, veille de la machine. On réessaie.
    if (r.outcome === "transient") {
      transientLeft--;
      (log.interruptions ??= []).push({
        at: stamp(),
        phase: label,
        raw: (r.raw ?? "").slice(0, 200),
      });
      if (transientLeft < 0) {
        say(`  ✗ ${label} : coupures techniques répétées, abandon`);
        return { ...r, outcome: "error" };
      }
      say(`  ↻ coupure technique (${(r.raw ?? "").slice(0, 60).trim()}) — reprise dans 2 min`);
      writeLogs(log);
      await sleep(120_000);
      currentResume = r.sessionId ?? currentResume;
      currentPrompt = promptDeReprise();
      continue;
    }

    if (r.outcome !== "rate_limited") return r;

    const at = parseResetAt(r.raw) ?? Date.now() + fallbackWaitMs;
    log.rateLimitHits.push({ at: stamp(), resumeAt: new Date(at).toLocaleString(), phase: label });
    writeLogs(log);
    if (i === maxRetries) return { ...r, outcome: "error", raw: "limites d'usage répétées" };
    await waitUntil(at, `limite d'usage pendant ${label}`);
    currentResume = r.sessionId ?? currentResume;
    currentPrompt = promptDeReprise();
  }
}

// ------------------------------------------------------- arbitrages du plan

/**
 * D1/D2 en mode agent. L'outil AskUserQuestion n'étant pas exposé en `-p`, le
 * plan pose ses arbitrages en prose ; une session courte les relit et retient
 * l'option recommandée. **Ce qui exige une règle absente de la documentation
 * n'est jamais tranché** (règle n°1) : l'arbitre le signale, et le runner passe
 * en blocage au lieu d'implémenter.
 */
async function decideArbitrages(planText, log) {
  if (!autoArbitrate || !planText?.trim()) return { texte: "", bloquant: null };

  const prompt =
    "Tu relis un plan de développement rédigé par un autre agent, sur un projet dont la règle " +
    "n°1 est : ne jamais inventer une formule, un seuil, une règle du RGAA, une règle de " +
    "conformité. Ta seule tâche est d'y repérer les ARBITRAGES soumis à décision.\n\n" +
    "Classe chacun :\n" +
    "- « technique » : choix d'implémentation, nommage, découpage, ordre des tests — tranchable.\n" +
    "- « métier » : exige une règle, une formule, un seuil ou une décision absente de la " +
    "documentation — NON tranchable.\n\n" +
    "Réponds UNIQUEMENT par du JSON, sans texte autour ni balises de code :\n" +
    '{"arbitrages":[{"titre":"...","nature":"technique|metier","choix":"A",' +
    '"resume_du_choix":"...","recommande":true,"alternatives":"B = ..., C = ..."}]}\n\n' +
    "Règles : pour un arbitrage « technique », retiens l'option marquée « recommandé », à défaut " +
    "la première, avec \"recommande\": false. Pour un arbitrage « métier », ne choisis rien : " +
    '"choix": null. S\'il n\'y a aucun arbitrage, réponds {"arbitrages":[]}. ' +
    "N'utilise aucun outil, ne lis aucun fichier, n'ajoute aucun commentaire.\n\n" +
    "--- PLAN ---\n" +
    planText +
    "\n--- FIN DU PLAN ---";

  say(`▸ ARBITRAGES — relecture du plan (${arbiterModel})`);
  const r = await runClaude({ prompt, mode: "plan", label: "ARBITRAGE", model: arbiterModel, quiet: true });
  log.costUsd += r.costUsd;
  for (const k of Object.keys(log.tokens)) log.tokens[k] += r.tokens?.[k] ?? 0;

  let parsed;
  try {
    const raw = (r.text ?? "").replace(/```json|```/g, "").trim();
    parsed = JSON.parse(raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1));
  } catch {
    say("  ⚠ arbitrages illisibles — la phase EXEC tranchera seule");
    log.arbitrages = { erreur: "réponse non parsable", brut: (r.text ?? "").slice(0, 400) };
    return { texte: "", bloquant: null };
  }

  const list = parsed.arbitrages ?? [];
  log.arbitrages = list;
  const metier = list.filter((a) => a.nature === "metier");
  if (metier.length) {
    say(`  ⛔ ${metier.length} arbitrage(s) métier — non tranchable(s) sans documentation`);
    for (const a of metier) say(`     · ${a.titre}`);
    return {
      texte: "",
      bloquant: metier.map((a) => a.titre).join(" ; "),
    };
  }
  if (!list.length) {
    say("  aucun arbitrage à trancher");
    return { texte: "", bloquant: null };
  }

  const lines = ["Arbitrages du plan, déjà tranchés — applique-les sans les rediscuter :"];
  for (const [i, a] of list.entries()) {
    say(`  ${i + 1}. ${a.titre} → ${a.choix}${a.recommande ? " (recommandé)" : " (1re option)"}`);
    lines.push(
      `${i + 1}. ${a.titre} → option ${a.choix}` +
        (a.recommande ? " (celle que le plan recommande)" : " (aucune recommandation : 1re option)") +
        (a.resume_du_choix ? ` — ${a.resume_du_choix}` : "")
    );
  }
  return { texte: lines.join("\n"), bloquant: null };
}

// --------------------------------------------------------------- dette

/**
 * Inventaire des constats `ouvert`, lu directement dans `docs/suivi/journal/`.
 * Aucun appel au modèle : c'est gratuit en jetons, et c'est ce qui permet de
 * surveiller la dette sur vingt chantiers sans la faire relire à chaque tour.
 *
 * Le plafond de 200 lignes de l'index est la seule borne du dispositif ; la
 * simulation de PROTOCOLE.md §8 le donne pour tenu jusqu'à 5 constats non
 * arbitrés par chantier. On s'arrête AVANT de le toucher, pour ne pas découvrir
 * le mur au milieu d'un chantier.
 */
function bilanConstats() {
  const ouverts = [];
  if (existsSync(journalDir)) {
    for (const f of readdirSync(journalDir).filter((x) => x.endsWith(".md"))) {
      const raw = readFileSync(path.join(journalDir, f), "utf8");
      let courant = null;
      for (const line of raw.split("\n")) {
        const t = line.match(/^##\s*\[([A-Z]+)\]\s*(.+)$/);
        if (t) {
          if (courant?.ouvert) ouverts.push(courant);
          courant = { type: t[1], titre: t[2].trim(), fichier: f, ouvert: false, destinations: [] };
          continue;
        }
        if (!courant) continue;
        if (/\*\*Statut\s*:\*\*\s*ouvert/i.test(line)) courant.ouvert = true;
        const d = line.match(/concerne\s+les?\s+lots?\s+([0-9a-z,\s ]+?)(?:\*|·|$)/i);
        if (d) courant.destinations = d[1].match(/[0-9]+[a-z]*/g) ?? [];
      }
      if (courant?.ouvert) ouverts.push(courant);
    }
  }
  const idx = path.join(repo, journalIndex);
  const lignes = existsSync(idx) ? readFileSync(idx, "utf8").split("\n").length : 0;
  const sansDestination = ouverts.filter((c) => !c.destinations.length);

  // Un constat ne remonte qu'à l'étape 0 de son lot de destination. Si ce lot
  // est déjà découpé — ou fait — cette étape a eu lieu : le constat est aussi
  // mort qu'un constat sans destination, mais l'index le montre rattaché.
  // C'est exactement le trou décrit dans PROTOCOLE.md §8, sous une autre forme.
  let etats = {};
  try {
    etats = Object.fromEntries(etatComplet().map((c) => [c.id, c.etat]));
  } catch {
    etats = {};
  }
  const perimes = ouverts.filter(
    (c) =>
      c.destinations.length &&
      c.destinations.every((d) => etats[d] && etats[d] !== "à faire")
  );
  return { ouverts, lignes, sansDestination, perimes, etats };
}

function afficherDette(b) {
  const parLot = {};
  for (const c of b.ouverts) {
    for (const d of c.destinations) (parLot[d] ??= []).push(c);
  }
  console.log(
    `\nDette : ${b.ouverts.length} constat(s) ouvert(s) · ` +
      `${b.sansDestination.length} sans destination · ` +
      `index à ${b.lignes}/200 lignes (alerte à ${seuilJournal})`
  );
  for (const [lot, l] of Object.entries(parLot).sort()) {
    console.log(`  lot ${lot} ← ${l.map((c) => `[${c.type}] ${c.titre}`).join(" · ")}`);
  }
  for (const c of b.sansDestination) {
    console.log(`  ⚠ sans destination — [${c.type}] ${c.titre} (${c.fichier})`);
  }
  for (const c of b.perimes ?? []) {
    const ou = c.destinations.map((d) => `${d} : ${b.etats[d]}`).join(", ");
    console.log(`  ⚠ rendez-vous manqué — [${c.type}] ${c.titre} → lot ${ou}`);
  }
  if (b.perimes?.length) {
    console.log(
      `  Ces constats visent un lot déjà découpé : leur étape 0 a eu lieu, rien ne les réveillera.`
    );
  }
  if (!b.ouverts.length) console.log("  aucun constat ouvert.");
}

// ------------------------------------------------------------------- gardes

/**
 * Après chaque action. Deux niveaux :
 *   bloquant → le run s'arrête (l'invariant est cassé, enchaîner l'aggrave)
 *   alerte   → consigné et affiché, le run continue
 */
function gardesCommunes({ commitAvant, action, attendCommit = true }) {
  const dur = [];
  const mou = [];

  const dirty = arbreSale();
  if (dirty) dur.push(`arbre git non propre :\n${dirty}`);

  const commitApres = git("rev-parse HEAD");
  const commits = commitApres === commitAvant
    ? []
    : gitSafe(`log --oneline ${commitAvant}..HEAD`).split("\n").filter(Boolean);
  // Un blocage qui n'a rien pu consigner (étape 0, aucune fiche n'existe encore)
  // n'a légitimement rien à commiter : l'exiger rendrait le contournement
  // inatteignable, et le run s'arrêterait là où il devrait passer au suivant.
  if (!commits.length && attendCommit) dur.push("aucun commit créé");
  if (!commits.length && !attendCommit) mou.push("aucun commit — rien n'a pu être consigné");
  if (commits.length > 1 && action === "ticket") {
    mou.push(`${commits.length} commits pour un seul ticket (D3 : un commit par ticket)`);
  }

  // Index générés : les générateurs sont déterministes (§6). Un `1` ici, c'est
  // soit un index périmé, soit une édition à la main — les deux sont interdits.
  const etat = sh("npm run etat");
  if (etat.code !== 0) dur.push(`\`npm run etat\` sort à ${etat.code} — index périmé ou fiche invalide :\n${etat.out.slice(-1200)}`);

  const journal = sh("npm run journal");
  if (journal.code !== 0) {
    const plafond = /plafond|200\s*lignes|d[ée]pass/i.test(journal.out);
    dur.push(
      plafond
        ? `plafond de ${journalIndex} dépassé — il faut ARBITRER des constats, jamais relever le plafond ` +
            `(CLAUDE.md, Interdictions/Suivi)`
        : `\`npm run journal\` sort à ${journal.code} :\n${journal.out.slice(-1200)}`
    );
  }

  if (commitApres !== commitAvant) {
    const fichiers = gitSafe(`diff --name-only ${commitAvant}..HEAD`).split("\n").filter(Boolean);

    // Fichiers protégés : l'agent n'y écrit jamais (CLAUDE.md, règle n°2).
    const proteges = fichiers.filter(
      (f) =>
        /^CLAUDE\.md$/.test(f) ||
        /^data\/source\//.test(f) ||
        (/^docs\/[^/]+\.md$/.test(f) && f !== "docs/JOURNAL.md")
    );
    if (proteges.length) dur.push(`fichiers protégés modifiés : ${proteges.join(", ")}`);

    // Invariant §7.4 : une entrée de journal ne se modifie ni ne se supprime.
    const diffJournal = gitSafe(`diff -U0 ${commitAvant}..HEAD -- docs/suivi/journal`);
    const supprimees = diffJournal
      .split("\n")
      .filter((l) => l.startsWith("-") && !l.startsWith("---") && l.slice(1).trim());
    if (supprimees.length) {
      dur.push(
        `${supprimees.length} ligne(s) retirée(s) de docs/suivi/journal — le journal est en ajout ` +
          `seul (invariant §7.4) :\n${supprimees.slice(0, 5).join("\n")}`
      );
    }

    // Invariant §7.8 : un ticket ne traverse pas deux couches.
    const domaine = fichiers.some((f) => /(^|\/)domain\//.test(f));
    const interface_ = fichiers.some((f) => /(^|\/)ui\//.test(f));
    if (action === "ticket" && domaine && interface_) {
      mou.push("le commit touche `domain/` et `ui/` — un ticket ne traverse pas deux couches (§7.8)");
    }

    // Constat sans destination : le seul mécanisme de remontée est `Concerne le lot N`.
    const ajouts = diffJournal
      .split("\n")
      .filter((l) => l.startsWith("+") && !l.startsWith("+++"))
      .map((l) => l.slice(1));
    let entree = null;
    for (const l of ajouts) {
      if (/^##\s*\[/.test(l)) {
        if (entree && !entree.destination) mou.push(`constat sans destination : « ${entree.titre} »`);
        entree = { titre: l.replace(/^##\s*/, "").trim(), destination: false };
      } else if (entree && /concerne\s+les?\s+lots?/i.test(l)) {
        entree.destination = true;
      }
    }
    if (entree && !entree.destination) mou.push(`constat sans destination : « ${entree.titre} »`);
  }

  return { dur, mou, commits };
}

/** Constats devenus inatteignables : à signaler tôt, pas à la fin du parcours. */
function gardeDette() {
  const b = bilanConstats();
  const mou = [];
  for (const c of b.perimes ?? []) {
    mou.push(
      `rendez-vous manqué : [${c.type}] ${c.titre} vise le lot ` +
        `${c.destinations.join(", ")}, déjà découpé — plus rien ne le fera remonter`
    );
  }
  if (b.lignes > seuilJournal - 20 && b.lignes <= seuilJournal) {
    mou.push(`${journalIndex} à ${b.lignes} lignes — arrêt prévu à ${seuilJournal}`);
  }
  return { dur: [], mou };
}

function gardesTests() {
  if (!lancerTests) return { dur: [], mou: ["`npm test` non lancé par le runner (verifierTests: false)"] };
  say("▸ VÉRIFICATION — npm test");
  const t = sh("npm test");
  return t.code === 0
    ? { dur: [], mou: [] }
    : { dur: [`\`npm test\` sort à ${t.code} :\n${t.out.slice(-2000)}`], mou: [] };
}

// -------------------------------------------------------------------- logs

function readAnswersSince(offset) {
  if (!existsSync(answersLog)) return { entries: [], offset };
  const all = readFileSync(answersLog, "utf8").split("\n").filter(Boolean);
  return { entries: all.slice(offset).map((l) => JSON.parse(l)), offset: all.length };
}

function nouveauLog(cible, action, chantier) {
  return {
    cible,
    action,
    chantier,
    startedAt: stamp(),
    sessionIds: [],
    answers: [],
    rateLimitHits: [],
    interruptions: [],
    hardLimit: false,
    commitBefore: git("rev-parse HEAD"),
    filesTouched: [],
    costUsd: 0,
    numTurns: 0,
    tokens: { input: 0, output: 0, cacheRead: 0, cacheWrite: 0 },
    arbitrages: null,
    gardes: { dur: [], mou: [] },
    finalStatus: "erreur",
  };
}

function writeLogs(log) {
  const base = path.join(logDir, String(log.cible).replace(/[^\w.-]/g, "_"));
  writeFileSync(`${base}.json`, JSON.stringify(log, null, 2));

  const kilo = (n) => `${Math.round((n ?? 0) / 1000)}k`;
  const tk = log.tokens ?? {};
  const md = [`# ${log.action} — ${log.cible}`, ""];
  md.push(
    `${log.startedAt} → ${log.finishedAt ?? "?"} · ${log.numTurns} tours · ` +
      `${log.rateLimitHits.length} coupure(s) · **${log.finalStatus}**`
  );
  md.push("");
  md.push(
    `Jetons : ${kilo(tk.input)} entrée · ${kilo(tk.output)} sortie · ` +
      `${kilo(tk.cacheRead)} lus en cache · ${kilo(tk.cacheWrite)} écrits en cache` +
      (log.costUsd ? ` · équivalent API $${log.costUsd.toFixed(2)}` : "")
  );
  md.push("", `Sessions : ${log.sessionIds.map((s) => `\`${s}\``).join(" → ") || "—"}`);

  if (log.rateLimitHits.length) {
    md.push("", "## Limites d'usage");
    for (const h of log.rateLimitHits) md.push(`- ${h.at} (${h.phase}) → reprise ${h.resumeAt}`);
  }

  const qs = (log.answers ?? []).flatMap((a) => a.questions ?? []);
  md.push("", `## Questions auto-répondues (${qs.length})`);
  if (!qs.length) md.push("_Aucune question posée._");
  for (const q of qs) {
    md.push("", `### ${q.header} — ${q.question}`);
    for (const o of q.options ?? []) {
      const picked = Array.isArray(q.chosen) ? q.chosen.includes(o.label) : q.chosen === o.label;
      md.push(`- ${picked ? `**➜ ${o.label}**` : o.label}${o.description ? ` — ${o.description}` : ""}`);
    }
    md.push(`> choisi via : ${q.source}`);
  }

  md.push("", "## Plan", log.plan || "_non capturé_");

  md.push("", "## Arbitrages");
  const arb = log.arbitrages;
  if (Array.isArray(arb) && arb.length) {
    for (const a of arb) {
      md.push("", `### ${a.titre} _(${a.nature ?? "?"})_`);
      md.push(
        a.nature === "metier"
          ? "- **non tranché** — exige une règle absente de la documentation (règle n°1)"
          : `- **retenu : ${a.choix}** — ${a.resume_du_choix ?? ""}`
      );
      if (a.alternatives) md.push(`- écartées : ${a.alternatives}`);
    }
  } else if (arb && arb.erreur) {
    md.push(`_Extraction impossible (${arb.erreur})._`);
  } else {
    md.push("_Aucun arbitrage soumis à décision dans le plan._");
  }

  md.push("", "## Gardes");
  if (!log.gardes.dur.length && !log.gardes.mou.length) md.push("_Toutes vertes._");
  for (const d of log.gardes.dur) md.push(`- ⛔ ${d}`);
  for (const m of log.gardes.mou) md.push(`- ⚠ ${m}`);

  md.push("", "## Commit");
  md.push(
    log.commitAfter && log.commitAfter !== log.commitBefore
      ? "```\n" + gitSafe(`log -1 --pretty=%h%n%B ${log.commitAfter}`, log.commitAfter) + "\n```"
      : "**Aucun commit créé.**"
  );
  if (log.filesTouched?.length) {
    md.push("", "## Fichiers du commit");
    for (const f of log.filesTouched) md.push(`- \`${f}\``);
  }
  md.push("", "## État du chantier", `- avant : ${log.etatAvant ?? "?"}`, `- après : ${log.etatApres ?? "?"}`);
  md.push("", "## Message final", log.finalText ?? "_(vide)_");

  writeFileSync(`${base}.md`, md.join("\n"));
  return `${base}.md`;
}

// ------------------------------------------------------------------ actions

/** Constats `ouvert` dont `Concerne` cite ce lot — l'entrée de l'étape 0. */
function constatsDuLot(id) {
  const vises = bilanConstats().ouverts.filter((c) => c.destinations.includes(id));
  if (!vises.length) return "Aucun constat ouvert ne vise ce lot.";
  return [
    `${vises.length} constat(s) ouvert(s) visent ce lot (relevés par le script, à vérifier dans les fichiers) :`,
    ...vises.map((c) => `- [${c.type}] ${c.titre} — \`docs/suivi/journal/${c.fichier}\``),
  ].join("\n");
}

function resumeEtat(s, cible) {
  const lignes = s.map((c) => {
    const n = c.fiche?.tickets?.length ?? 0;
    const faits = c.fiche?.tickets?.filter((t) => t.etat === "fait").length ?? 0;
    return `- ${c.id} — ${c.titre} : ${c.etat}${n ? ` (${faits}/${n} tickets)` : ""}`;
  });
  return [`Cible : ${cible}`, "", "Chantiers :", ...lignes].join("\n");
}

function remplir(template, vars) {
  let out = template ?? "";
  // Remplacement par fonction : un plan contenant `$&`, `$'` ou `$1` serait sinon
  // réinterprété par String.replaceAll et corromprait le prompt.
  for (const [k, v] of Object.entries(vars)) out = out.replaceAll(`{{${k}}}`, () => v ?? "");
  return out;
}

/** Deux phases : PLAN (rien n'est écrit) puis EXEC (écrit, régénère, commite). */
async function actionDeuxPhases({ log, planTemplate, execTemplate, vars, etiquette }) {
  let answersOffset = readAnswersSince(1e9).offset;

  const plan = await runPhase({
    prompt: remplir(planTemplate, vars),
    mode: "plan",
    label: `PLAN ${etiquette}`,
    log,
  });
  log.answers.push(...readAnswersSince(answersOffset).entries);
  answersOffset = readAnswersSince(1e9).offset;
  log.plan = plan.text;

  if (plan.outcome !== "done") {
    log.finalText = plan.raw;
    return { ok: false, motif: `phase PLAN : ${plan.raw}` };
  }

  // Le plan a lui-même déclaré le blocage : on ne l'implémente pas.
  const declare = (plan.text ?? "").match(/^(?:TICKET|CHANTIER)\s+BLOQU[ÉE]\s*:\s*(.+)$/im);
  if (declare) return { ok: false, bloquant: declare[1].trim(), motif: "blocage déclaré par le plan" };

  const { texte: decisions, bloquant } = await decideArbitrages(plan.text, log);
  if (bloquant) return { ok: false, bloquant, motif: "arbitrage métier non tranchable" };

  if (freshExec) say("⟳ contexte du plan vidé, nouvelle session pour l'exécution");
  const impl = await runPhase({
    prompt: remplir(execTemplate, { ...vars, PLAN: plan.text ?? "", ARBITRAGES: decisions }),
    mode: execMode,
    resumeId: freshExec ? undefined : plan.sessionId,
    label: `EXEC ${etiquette}`,
    log,
  });
  log.answers.push(...readAnswersSince(answersOffset).entries);
  log.finalText = impl.text;

  const declareExec = (impl.text ?? "").match(/^(?:TICKET|CHANTIER)\s+BLOQU[ÉE]\s*:\s*(.+)$/im);
  if (declareExec) return { ok: impl.outcome === "done", bloquantSignale: declareExec[1].trim() };
  return impl.outcome === "done"
    ? { ok: true }
    : { ok: false, motif: `phase EXEC : ${impl.raw}` };
}

/** Une seule phase, en écriture (clôture, blocage). */
async function actionUnePhase({ log, template, vars, etiquette }) {
  const answersOffset = readAnswersSince(1e9).offset;
  const r = await runPhase({
    prompt: remplir(template, vars),
    mode: execMode,
    label: etiquette,
    log,
  });
  log.answers.push(...readAnswersSince(answersOffset).entries);
  log.finalText = r.text;
  const refus = (r.text ?? "").match(/^CLOTURE\s+REFUS[ÉE]E?\s*:\s*(.+)$/im);
  if (refus) return { ok: false, refus: refus[1].trim(), motif: "clôture refusée" };
  return r.outcome === "done" ? { ok: true } : { ok: false, motif: `${etiquette} : ${r.raw}` };
}

/** Consigne un blocage dans la fiche et le journal, puis commite. Le run continue ailleurs. */
async function marquerBloque({ chantier, ticket, raison, log }) {
  say(`⛔ blocage — ${raison}`);
  const r = await actionUnePhase({
    log,
    template: cfg.blocageTemplate,
    vars: {
      CHANTIER: chantier.id,
      TITRE: chantier.titre,
      TICKET: ticket?.id ?? "—",
      FICHE: chantier.fiche ? path.relative(repo, chantier.fiche.chemin) : "—",
      RAISON: raison,
      JOURNAL_INDEX: journalIndex,
    },
    etiquette: "BLOCAGE",
  });
  return r;
}

// ------------------------------------------------------------------- écrans

function afficherEtat(s) {
  console.log("");
  console.log("Chantier                                        Tickets   État");
  for (const c of s) {
    const n = c.fiche?.tickets?.length ?? 0;
    const faits = c.fiche?.tickets?.filter((t) => t.etat === "fait").length ?? 0;
    const cpt = n ? `${faits}/${n}` : "—";
    const label = `${c.id} — ${c.titre}`.slice(0, 46).padEnd(46);
    const div = c.etatIndex && sansAccent(c.etatIndex) !== sansAccent(c.etat) ? `  ⚠ index dit « ${c.etatIndex} »` : "";
    console.log(`  ${label}  ${cpt.padEnd(8)}  ${c.etat}${div}`);
    for (const a of c.fiche?.anomalies ?? []) console.log(`      ⚠ ${a}`);
  }
}

function afficherDeps(s) {
  console.log("\nDépendances déclarées (config.json) — à relire contre ROADMAP.md §3 :\n");
  for (const c of s) {
    const d = deps[c.id] ?? [];
    const manquantes = depsManquantes(c.id, s);
    console.log(
      `  ${c.id.padEnd(4)} ← ${(d.join(", ") || "—").padEnd(12)}` +
        `${manquantes.length ? `  (en attente de ${manquantes.join(", ")})` : "  prêt"}`
    );
  }
  console.log("\n⚠ Aucun test du dépôt ne vérifie cet ordre (PROTOCOLE.md §8) : c'est ici qu'il vit.");
}

function printQuestions() {
  const files = readdirSync(logDir).filter((f) => f.endsWith(".json")).sort();
  let total = 0;
  for (const f of files) {
    let log;
    try {
      log = JSON.parse(readFileSync(path.join(logDir, f), "utf8"));
    } catch {
      continue;
    }
    const qs = (log.answers ?? []).flatMap((a) => a.questions ?? []);
    console.log(`\n━━━ ${log.cible ?? f} ━━━  ${log.startedAt ?? ""}  [${log.finalStatus ?? "?"}]`);
    if (!qs.length) {
      console.log("   (aucune question posée)");
      continue;
    }
    for (const q of qs) {
      total++;
      console.log(`\n   ${q.header} — ${q.question}`);
      for (const o of q.options ?? []) {
        const picked = Array.isArray(q.chosen) ? q.chosen.includes(o.label) : q.chosen === o.label;
        console.log(`     ${picked ? "➜" : " "} ${o.label}${o.description ? ` — ${o.description}` : ""}`);
      }
      console.log(`     [${q.source}]`);
    }
  }
  console.log(`\n${total} question(s) auto-répondue(s) sur ${files.length} action(s).`);
  if (!existsSync(answersLog)) {
    console.log(
      `⚠ ${path.relative(repo, answersLog)} n'existe pas : le hook n'a jamais été déclenché.\n` +
        `  Vérifie .claude/settings.json (menu /hooks dans une session interactive).`
    );
  }
}

function writeRunSummary(commitDepart, journalRun) {
  const head = git("rev-parse HEAD");
  const md = [`# Run du ${stamp()}`, ""];
  for (const e of journalRun) md.push(`- ${e}`);
  md.push("");
  if (head !== commitDepart) {
    md.push("## Commits", "```", gitSafe(`log --oneline ${commitDepart}..HEAD`), "```", "");
    md.push("## Fichiers", "```", gitSafe(`diff --stat ${commitDepart}..HEAD`), "```", "");
    md.push("## Pour relire", "```bash", `git diff ${commitDepart.slice(0, 8)}..HEAD`, "```");
  } else {
    md.push("_Aucun commit sur ce run._");
  }
  const p = path.join(logDir, `run-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "")}.md`);
  writeFileSync(p, md.join("\n"));
  return p;
}

// ------------------------------------------------------------------- boucle

/**
 * Une requête minimale avant tout le reste. Un run non surveillé qui découvre
 * « Not logged in » sur sa première phase a perdu son créneau ; ici il perd
 * dix secondes et dit quoi faire.
 */
async function verifierAuth() {
  say("▸ VÉRIFICATION — authentification du CLI");
  let r;
  let sortie = "";
  // Une coupure réseau ne doit pas passer pour un défaut d'authentification :
  // ce contrôle est le tout premier appel du run, et c'est le moment où le
  // réseau n'est pas encore réveillé.
  for (let i = 0; i < 3; i++) {
    r = spawnSync(claudeBin, ["-p", "Réponds exactement : ok"], {
      cwd: repo,
      encoding: "utf8",
      env: envClaude(),
      timeout: 180_000,
    });
    sortie = `${r.stdout ?? ""}${r.stderr ?? ""}`.trim();
    if (r.status === 0 || !isTransient(sortie) || i === 2) break;
    say(`  ↻ coupure technique pendant le contrôle — nouvel essai dans 30 s`);
    await sleep(30_000);
  }

  if (r.error?.code === "ENOENT") {
    throw new Error(`CLI introuvable : « ${claudeBin} ». Vérifie « claudeBin » dans ${configPath}.`);
  }
  if (/not logged in|please run \/login|login expired|invalid api key|unauthor/i.test(sortie)) {
    const dir = claudeConfigDir ?? "~/.claude";
    throw new Error(
      `Le CLI n'est pas authentifié pour ${dir} :\n  ${sortie.split("\n")[0]}\n\n` +
        `Sur macOS, CLAUDE_CONFIG_DIR ne déplace PAS les identifiants : ils vivent dans le\n` +
        `trousseau, qui n'a qu'une entrée par utilisateur. Deux comptes se délogent donc.\n\n` +
        `Correctif ponctuel :\n` +
        `  CLAUDE_CONFIG_DIR=${dir} claude        puis /login, puis /status\n\n` +
        `Correctif durable, pour deux comptes côte à côte :\n` +
        `  CLAUDE_CONFIG_DIR=${dir} claude setup-token\n` +
        `  # colle la sortie dans un fichier, chmod 600, puis dans ${configPath} :\n` +
        `  "claudeOauthTokenFile": "${dir}/token"`
    );
  }
  if (r.status !== 0) {
    throw new Error(`Le CLI a échoué au démarrage (code ${r.status}) :\n${sortie.slice(0, 600)}`);
  }
  if (process.env.ANTHROPIC_API_KEY) {
    console.log(
      `⚠ ANTHROPIC_API_KEY est défini dans ton environnement. En mode -p, la clé est TOUJOURS\n` +
        `  utilisée quand elle est présente : ce run consommerait des crédits API au lieu de\n` +
        `  ton abonnement. Lance « unset ANTHROPIC_API_KEY » si ce n'est pas voulu.`
    );
  }
  say(`  ✓ authentifié${oauthToken ? " (jeton longue durée)" : ""}`);
}

function preflight() {
  if (!existsSync(repo)) throw new Error(`Dépôt introuvable : ${repo}`);
  if (!existsSync(path.join(repo, "package.json"))) throw new Error(`package.json absent de ${repo}`);
  const scripts = JSON.parse(readFileSync(path.join(repo, "package.json"), "utf8")).scripts ?? {};
  for (const s of ["etat", "journal", "test"]) {
    if (!scripts[s]) console.log(`⚠ script npm « ${s} » absent de package.json`);
  }
  const dirty = arbreSale();
  if (dirty) throw new Error(`Arbre git non propre au démarrage :\n${dirty}`);
  if (logDansDepot) {
    const ignore = sh(`git check-ignore -q ${logDirRelatif}`).code === 0;
    if (!ignore) {
      console.log(
        `⚠ ${logDirRelatif}/ n'est pas dans .gitignore. Le runner l'exclut de ses contrôles, ` +
          `mais ajoute-le : sinon un « git add » de l'agent finira par embarquer les logs.`
      );
    }
  }
}

async function main() {
  if (showQuestions) return printQuestions();
  if (verifierCommit) {
    const base = gitSafe(`rev-parse ${verifierCommit}`);
    if (!base) throw new Error(`Référence git inconnue : ${verifierCommit}`);
    console.log(`Gardes sur ${verifierCommit}..HEAD (${gitSafe('log -1 --pretty=oneline --abbrev-commit')})\n`);
    const g = gardesCommunes({ commitAvant: base, action: "ticket" });
    const t = gardesTests();
    const dur = [...g.dur, ...t.dur];
    const mou = [...g.mou, ...t.mou];
    for (const d of dur) console.log(`⛔ ${d}`);
    for (const m of mou) console.log(`⚠ ${m}`);
    if (!dur.length && !mou.length) console.log("✓ toutes vertes");
    return;
  }

  console.log(
    `Runner    : cycle v2 — anti-veille ${caffeine ? "ACTIF" : "inactif"} · ` +
      `coupures techniques réessayées (${cfg.maxTransientRetries ?? 5}×) · ` +
      `limites d'usage attendues (${maxRetries}×) · arbitrages auto ${autoArbitrate ? "ON" : "OFF"}`
  );
  console.log(`Dépôt     : ${repo}`);
  console.log(`État      : ${path.relative(repo, etatPath)} (généré — jamais écrit par le runner)`);
  console.log(`Fiches    : ${path.relative(repo, chantiersDir)}`);
  console.log(`Séquence  : plan → ${execMode} → commit (pas de push)`);
  console.log(`Compte    : ${claudeConfigDir ?? "~/.claude (défaut)"} — abonnement, pas de crédits API`);

  const s0 = etatComplet();
  verifierGrapheDependances(s0);
  afficherEtat(s0);
  if (showDeps) return afficherDeps(s0);
  if (showDette) return afficherDette(bilanConstats());
  if (showEtat) return afficherDette(bilanConstats());
  if (reprendre) return reprendreTicket(reprendre, s0);

  const c0 = choisirCible(s0);
  if (c0.erreur) throw new Error(c0.erreur);
  if (c0.bloques?.length) console.log(`\nBloqués : ${c0.bloques.join(" · ")}`);
  if (c0.enAttente?.length) console.log(`En attente : ${c0.enAttente.join(" · ")}`);
  console.log(
    `\nProchaine action : ${
      c0.chantier ? `${forcedAction ?? c0.action} sur ${c0.chantier.id}${c0.ticket ? ` / ${c0.ticket.id}` : ""}` : "aucune"
    }`
  );
  if (dryRun) return;
  preflight();
  await verifierAuth();

  const commitDepart = git("rev-parse HEAD");
  const journalRun = [];
  const ecartes = new Set();
  let rejeuxRestants = cfg.rejouerActionEchouee ?? 2;
  let compte = 0;
  let raison = "";

  while (true) {
    const s = etatComplet();
    const cible = choisirCible(s, ecartes);
    if (cible.erreur) {
      raison = `✗ ${cible.erreur}`;
      break;
    }
    if (!cible.chantier) {
      raison = cible.bloques?.length
        ? `⏹ Plus rien à traiter. Bloqués : ${cible.bloques.join(" · ")}`
        : "✓ Tous les chantiers traitables sont faits.";
      break;
    }
    if (maxActions && compte >= maxActions) {
      raison = `⏹ Limite de ${maxActions} action(s) par exécution.`;
      break;
    }

    const { chantier } = cible;
    const action = forcedAction ?? cible.action;
    let ticket = cible.ticket;
    if (only) {
      if (action !== "ticket" || ticket?.id !== only) {
        raison = `⏹ --only ${only} : la prochaine action est ${action} sur ${chantier.id}${ticket ? ` / ${ticket.id}` : ""}.`;
        break;
      }
    }

    const cibleNom = action === "ticket" ? ticket.id : `${chantier.id}-${action}`;
    const etatAvant = chantier.etat;
    const avant = empreinte(s);

    console.log("");
    say(`━━━ ${action.toUpperCase()} ${chantier.id}${ticket ? ` / ${ticket.id}` : ""} ━━━ (${chantier.titre})`);

    const log = nouveauLog(cibleNom, action, chantier.id);
    log.etatAvant = etatAvant;
    const vars = {
      CHANTIER: chantier.id,
      TITRE: chantier.titre,
      TICKET: ticket?.id ?? "",
      LIBELLE: ticket?.libelle ?? "",
      LIGNE_TICKET: ticket?.ligne ?? "",
      LIRE: ticket?.lire ?? "",
      REGLE: ticket?.regle ?? "",
      FICHE: chantier.fiche ? path.relative(repo, chantier.fiche.chemin) : "—",
      ETAT: resumeEtat(s, cibleNom),
      JOURNAL_INDEX: journalIndex,
      CONSTATS: constatsDuLot(chantier.id),
      POLITIQUE_CONSTATS: cfg.politiqueEtape0?.[politiqueConstats] ?? "",
      REPRISE:
        ticket?.etat === "en cours"
          ? "⚠ Ce ticket est déjà à `en cours` : une session précédente a été interrompue. " +
            "Commence par `git log -1` et `git status` pour voir ce qui est déjà livré, et ne " +
            "refais pas ce qui est fait."
          : "",
    };
    log.vars = vars;

    let r;
    if (action === "decoupe") {
      r = await actionDeuxPhases({
        log,
        planTemplate: cfg.decoupePlanTemplate,
        execTemplate: cfg.decoupeExecTemplate,
        vars,
        etiquette: `DECOUPE ${chantier.id}`,
      });
    } else if (action === "ticket") {
      r = await actionDeuxPhases({
        log,
        planTemplate: cfg.ticketPlanTemplate,
        execTemplate: cfg.ticketExecTemplate,
        vars,
        etiquette: ticket.id,
      });
    } else {
      r = await actionUnePhase({
        log,
        template: cfg.clotureTemplate,
        vars,
        etiquette: `CLOTURE ${chantier.id}`,
      });
    }

    // Blocage : on consigne, puis on passe au chantier suivant (§1, §5 D1).
    if (r.bloquant) {
      await marquerBloque({ chantier, ticket, raison: r.bloquant, log });
      journalRun.push(`⛔ ${chantier.id}${ticket ? `/${ticket.id}` : ""} bloqué — ${r.bloquant}`);
    }

    const apresEtat = etatComplet();
    const chApres = apresEtat.find((c) => c.id === chantier.id);
    log.etatApres = chApres?.etat;
    const rienBouge = empreinte(apresEtat) === avant;

    const gc = gardesCommunes({
      commitAvant: log.commitBefore,
      action,
      attendCommit: !(r.bloquant && rienBouge),
    });
    const gt = r.ok || r.bloquant ? gardesTests() : { dur: [], mou: [] };
    const gd = gardeDette();
    log.gardes = {
      dur: [...gc.dur, ...gt.dur, ...gd.dur],
      mou: [...gc.mou, ...gt.mou, ...gd.mou],
    };
    log.commitAfter = git("rev-parse HEAD");
    if (log.commitAfter !== log.commitBefore) {
      log.filesTouched = gitSafe(`diff --name-only ${log.commitBefore}..HEAD`).split("\n").filter(Boolean);
    }
    log.finalStatus = r.bloquant
      ? "bloqué"
      : r.ok
        ? log.gardes.dur.length
          ? "gardes rouges"
          : "ok"
        : "erreur";
    log.finishedAt = stamp();
    const mdPath = writeLogs(log);
    compte++;

    const tk = log.tokens;
    console.log("");
    say(
      `${log.finalStatus === "ok" ? "✓" : "✗"} ${cibleNom} — ${etatAvant} → ${log.etatApres} — ` +
        `${Math.round((tk.input + tk.output) / 1000)}k jetons (+${Math.round(tk.cacheRead / 1000)}k cache) — ` +
        `${path.relative(process.cwd(), mdPath)}`
    );
    for (const m of log.gardes.mou) console.log(`  ⚠ ${m}`);
    for (const d of log.gardes.dur) console.log(`  ⛔ ${d}`);
    if (log.permissionBlocked) {
      console.log(
        `  ⚠ des commandes ont été REFUSÉES faute d'autorisation (mode ${execMode}).\n` +
          `    Pour un run sans surveillance : "executionMode": "bypassPermissions".`
      );
    }

    // Plafond de dépense : rien ne le lèvera, on sort tout de suite.
    if (log.hardLimit) {
      raison =
        `⏹ Plafond de dépense atteint sur ce compte. Aucune attente ne le lèvera :\n` +
        `   ${(log.finalText ?? "").slice(0, 200).trim()}`;
      break;
    }

    // Échec sans rien avoir écrit : l'état est intact, l'action est rejouable
    // telle quelle. C'est le cas d'une coupure technique en fin de phase.
    const rienEcrit =
      rienBouge && !arbreSale() && log.commitAfter === log.commitBefore;
    if (!r.ok && !r.bloquant && rienEcrit && rejeuxRestants > 0) {
      rejeuxRestants--;
      say(`  ↻ ${cibleNom} rejoué (arbre propre, rien d'écrit) — ${rejeuxRestants} essai(s) restant(s)`);
      continue;
    }

    if (r.refus) {
      raison = `⏹ Clôture de ${chantier.id} refusée par l'agent : ${r.refus}\n   Le critère de ROADMAP.md §2 n'est pas constaté au vert — c'est à toi de regarder.`;
      break;
    }
    if (!r.ok && !r.bloquant) {
      raison = `⏹ ${cibleNom} : ${r.motif ?? "échec"}.`;
      break;
    }
    if (r.bloquant && rienBouge && !log.gardes.dur.length) {
      ecartes.add(chantier.id);
      journalRun.push(`⛔ ${chantier.id} écarté (blocage non consignable dans une fiche)`);
      console.log(`  ⛔ ${chantier.id} écarté pour ce run — on passe au chantier suivant`);
      continue;
    }
    if (log.gardes.dur.length) {
      if (autoConfirm) {
        raison = `⏹ Gardes rouges après ${cibleNom} — arrêt (enchaîner sur un dépôt cassé aggrave).`;
        break;
      }
      if (!(await confirm("Continuer malgré les gardes rouges ?"))) {
        raison = "⏹ Arrêt demandé.";
        break;
      }
    }

    journalRun.push(
      `${log.finalStatus === "ok" ? "✓" : "✗"} ${action} ${cibleNom} : ${etatAvant} → ${log.etatApres}`
    );

    if (rienBouge) {
      raison = `⏹ ${cibleNom} n'a rien fait avancer (état identique) — arrêt pour éviter une boucle.`;
      break;
    }
    const dette = bilanConstats();
    if (dette.lignes > seuilJournal) {
      afficherDette(dette);
      raison =
        `⏹ ${journalIndex} est à ${dette.lignes} lignes (alerte ${seuilJournal}, plafond 200).\n` +
        `   Arrêt AVANT le mur : il faut arbitrer des constats, jamais relever le plafond.\n` +
        `   L'arbitrage est une décision humaine (PROTOCOLE.md §5, D1 mode manuel).`;
      break;
    }
    if (only) {
      raison = `⏹ Mode --only ${only}.`;
      break;
    }
    if (action === "cloture" && stopAtChantierEnd) {
      raison = `⏹ Chantier ${chantier.id} clos. Arrêt pour ta relecture avant d'enchaîner.`;
      break;
    }
    console.log("  ⟳ contexte vidé — l'action suivante repart d'une session neuve");
  }

  console.log(`\n${raison}`);
  afficherEtat(etatComplet());
  afficherDette(bilanConstats());
  const p = writeRunSummary(commitDepart, journalRun);
  console.log(`\nRésumé : ${path.relative(process.cwd(), p)}`);
  if (git("rev-parse HEAD") !== commitDepart) {
    console.log(`À relire : git diff ${commitDepart.slice(0, 8)}..HEAD`);
    console.log("Quand tu as validé : git push origin main");
  }
}

main().catch((e) => {
  console.error(`\n✗ ${e.message}`);
  process.exit(1);
});
