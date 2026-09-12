# Runner de cycle — Everyone

Pilote le CLI `claude` sur le cycle `/decoupe → /ticket → /cloture` de `docs/suivi/PROTOCOLE.md`,
en **mode agent** (§1 et §5). Zéro dépendance npm, abonnement et non crédits API.

```bash
# pilote automatique — le runner tient lui-même l'anti-veille
node run-cycle.mjs config.json --yes 2>&1 | tee -a .ticket-logs/run.log
```

---

## Avant le premier run — quatre choses

1. **`repo`** dans `config.json` : le chemin absolu du dépôt Everyone.
2. **`.ticket-logs/` dans `.gitignore`.** Le runner écrit dedans après chaque action ; sans cette
   ligne, un `git add` de l'agent finira par embarquer les logs. Le runner les exclut de ses propres
   contrôles et te prévient au démarrage, mais il ne touche pas à ton `.gitignore`.
3. **`dependances`** — voir plus bas. C'est le seul endroit où tu peux te tromper en silence.
4. **Copie le hook de Vision** : `.claude/hooks/answer-recommended.mjs` et son entrée dans
   `.claude/settings.json`. C'est lui qui répond aux `AskUserQuestion` en retenant l'option
   « recommandé ». Sans lui, une question posée en session **bloque la phase jusqu'au timeout** —
   exactement ce qu'il ne faut pas quand personne n'est devant l'écran.

Puis, dans l'ordre :

```bash
node run-cycle.mjs config.json --deps      # relire le graphe des dépendances
node run-cycle.mjs config.json --dry-run   # la cible qu'il choisirait, sans rien faire
node run-cycle.mjs config.json --chantier 4 --action decoupe   # une découpe, sans --yes
```

---

## Le pilote automatique

Avec la configuration livrée (`stopAtChantierEnd: false`), un seul lancement fait :

```
chantier à faire → découpe → commit → contexte vidé
                 → ticket 1 → npm test → commit → contexte vidé
                 → ticket 2 → …
                 → clôture (critère constaté) → commit
                 → chantier suivant → découpe → …
```

Le contexte est vidé entre chaque action : chaque phase repart d'une session neuve. C'est ce que
demande `PROTOCOLE.md` §4 (« le contexte se vide entre deux tickets »), et c'est aussi ce qui borne
la consommation — voir « Le temps long ».

### La commande, et la veille

```bash
node run-cycle.mjs config.json --yes 2>&1 | tee -a .ticket-logs/run.log
```

Pas besoin de préfixer par `caffeinate` : le runner tient lui-même une assertion anti-veille liée à
son PID (`caffeinate -dimsu -w`), relâchée quand il se termine. La bannière de démarrage affiche
`anti-veille ACTIF`. Garde la machine branchée : l'assertion système n'agit que sur secteur. Pour
survivre à la fermeture du terminal :

```bash
tmux new -s everyone     # la commande ci-dessus, Ctrl-b d pour détacher
```

C'est le point qui coûtait le plus cher sans qu'on le voie : une veille pendant une attente de quota
coupait la session, et le réveil trouvait un run mort.

### Les quatre façons dont un run peut être interrompu

| | Réaction |
|---|---|
| **Limite d'usage** (fenêtre de 5 h) | attente jusqu'à l'heure de reset lue dans le message, puis reprise de la même session — `maxRateLimitRetries: 16` |
| **Coupure technique** (réseau, socket, veille) | pause de 2 min et reprise — `maxTransientRetries: 5` |
| **Plafond de dépense** (crédits, facturation) | **arrêt immédiat** : aucune attente ne le lèvera, et attendre seize fois coûterait la nuit |
| **Échec sans rien avoir écrit** | l'action est rejouée telle quelle — `rejouerActionEchouee: 2` |

La distinction entre ces quatre cas est ce qui sépare un run qui traverse la nuit d'un run qui meurt
à 2 h du matin. Le CLI sort en code non nul dans les quatre : le runner classe d'abord le message,
et le code de sortie n'écrase jamais un diagnostic déjà posé.

### Quand il s'arrête tout seul

| | |
|---|---|
| Garde rouge | un invariant est cassé — enchaîner l'aggraverait |
| Clôture refusée | le critère de `ROADMAP.md` n'est pas au vert : c'est à toi de regarder |
| Action sans effet | rien n'a bougé dans l'état — protection contre la boucle |
| Journal à `journalSeuilAlerte` | il faut arbitrer des constats, et c'est une décision humaine |
| Limites d'usage répétées | après `maxRateLimitRetries` tentatives |

Un chantier **bloqué** ne l'arrête pas : il est consigné et le runner passe au chantier suivant
traitable. Si le blocage survient à l'étape 0, avant qu'une fiche existe, il n'y a rien à consigner :
le chantier est alors écarté pour la durée du run, et signalé à la fin.

Mais un ticket `bloqué` gèle son chantier entier (`PROTOCOLE.md` §2) et, par le graphe de
dépendances, tout ce qui le suit : si le lot bloqué est en tête de chaîne, le run s'arrête sur
`⏹ Plus rien à traiter`. C'est voulu — la règle n°1 interdit de trancher à la place de la
documentation. Le chemin de retour est `--reprendre`, une fois l'arbitrage écrit dans le document
qui fait autorité :

```bash
node outils/agent/run-cycle.mjs outils/agent/config.json \
  --reprendre 1-4 --motif "arbitrage ARCHITECTURE.md §5.2 : …"
```

Elle repasse le ticket à `à faire`, remplace la phrase `**Bloqué :** …` de sa `Remarque` par la
raison de la reprise, régénère `ETAT.md`, et **ne commite pas** : le diff est relu par toi. Elle
refuse un ticket inconnu, un ticket qui n'est pas `bloqué`, et un appel sans `--motif`. Elle ne
débloque rien d'elle-même : le constat du journal reste `ouvert`, et seul l'arbitrage humain rend le
ticket reprenable.

---

## Les limites d'usage

Sur une coupure, le runner lit l'heure de reset dans le message (epoch, `resets 1pm`, fuseau entre
parenthèses), attend jusque-là plus 90 secondes, puis **reprend la même session** avec le prompt de
reprise — qui commence par `git status` et `git diff` pour ne pas refaire ce qui est fait.

`fallbackWaitMinutes: 30` ne sert que si l'heure de reset est illisible : 16 × 30 min couvrent alors
8 heures, de quoi passer une fenêtre de 5 h. Si tu touches une **limite hebdomadaire**, aucune
attente raisonnable ne la franchira : le runner épuisera ses tentatives puis s'arrêtera proprement —
l'état du dépôt est cohérent à chaque commit, donc rien n'est perdu.

---

## La dette — ce que j'ai pu faire, et ce que je n'ai pas pu

Tu voulais une repasse de correction de dette en fin de chantier. Je ne l'ai pas écrite comme ça, et
je préfère te dire pourquoi avant que tu lances.

**Ce qui l'interdit.** Corriger de la dette hors ticket contredit trois choses à la fois : « un
ticket à la fois », « aucun fichier hors du périmètre du ticket », et le fait qu'un travail sans
ticket n'apparaît nulle part dans le suivi. Surtout, clore un constat suppose de changer son
`Statut` — or `CLAUDE.md` est explicite : *« Le statut et une ligne finale `Arbitrage.` sont les
seuls champs modifiables d'une entrée, et seulement quand l'humain tranche. »* Un agent qui passerait
des constats à `traité` pour faire baisser le compteur ferait exactement ce que le dispositif
cherche à empêcher.

**Ce que j'ai fait à la place**, qui sert le même objectif en restant dans le protocole :

- `politiqueConstats: "traiter-en-tickets"` (livré par défaut). À l'**étape 0** de chaque découpe —
  le moment que la documentation a prévu pour ça — l'agent transforme en **tickets du chantier** les
  constats qui le visent, quand la résolution est purement technique et tient dans le périmètre du
  lot. Le reste est reporté avec sa raison. La dette est donc traitée à mesure au lieu de s'accumuler
  jusqu'au lot 9. Le statut du constat, lui, reste `ouvert` : il t'attend.
- `politiqueConstats: "reporter"` reste disponible : c'est la lettre stricte de `PROTOCOLE.md` §5.
- Le runner **relève lui-même** les constats visant le lot et les injecte dans le prompt de découpe.
  L'étape 0 ne peut plus en manquer un par une recherche imparfaite, et ça coûte zéro jeton.
- `node run-cycle.mjs config.json --dette` donne l'inventaire complet : constats ouverts groupés par
  lot de destination, ceux sans destination, remplissage de l'index. Lecture directe des fichiers,
  aucun appel au modèle. Clore un lot de constats devient une revue de deux minutes.
- **Le rendez-vous manqué.** Un constat ne remonte qu'à l'étape 0 de son lot de destination. S'il
  vise un lot **déjà découpé**, cette étape a eu lieu : il est aussi mort qu'un constat sans
  destination, alors que l'index le montre rattaché. C'est le trou de `PROTOCOLE.md` §8 sous une
  autre forme — le dépôt en comptait douze la première fois. Le runner le détecte après chaque
  action et le liste dans `--dette`.
- Le runner s'arrête à `journalSeuilAlerte` (170 lignes sur 200) **avant** de toucher le plafond,
  plutôt que de le découvrir au milieu d'un chantier. La simulation de `PROTOCOLE.md` §8 donne le
  plafond pour tenu jusqu'à 5 constats non arbitrés par chantier ; au-delà, c'est un signal.

---

## Le temps long — la consommation ne croît pas

C'était ta vraie question. Le découpage lui-même est ce qui protège : chaque action repart d'une
session neuve, et son contexte est borné par construction.

| Ce qui entre dans le contexte | Croît avec le nombre de chantiers ? |
|---|---|
| La colonne `Lire` du ticket | non — c'est tout l'intérêt du découpage |
| La fiche du chantier courant | non — une fiche par chantier, une seule lue à la fois |
| `ETAT.md` | non — une ligne par chantier ; 51 lignes mesurées à 20 chantiers (§8) |
| `docs/JOURNAL.md` | **borné à 200 lignes**, et le runner s'arrête à 170 |
| `docs/suivi/journal/lot-N.md` | croît, mais un seul fichier est lu, à l'étape 0 de son lot |
| Le résumé d'état injecté par le runner | non — une ligne par chantier, 20 lignes |
| `.ticket-logs/` | croît, et n'est **jamais** lu par le modèle |

Le coût par ticket est donc à peu près constant du lot 1 au lot 9. J'ai mis `freshExecSession: true`
pour cette raison : l'exécution repart d'une session vierge avec le plan réinjecté en texte, au lieu
de prolonger la session d'exploration du plan. Deux sessions courtes coûtent moins qu'une longue, et
surtout leur coût ne dépend pas de ce que l'exploration a ouvert. Si tu préfères le comportement de
Vision, mets `false`.

Le seul mécanisme qui gonfle vraiment un contexte, c'est la reprise après limite d'usage : chaque
`--resume` rallonge la même session. C'est borné par `maxRateLimitRetries`, et c'est le prix à payer
pour ne pas refaire du travail déjà commité.

Enfin, les vérifications du runner — `npm test`, `npm run etat`, `npm run journal`, l'inventaire de
dette, les huit gardes — ne coûtent **aucun jeton**. C'est délibéré : tout ce qui peut être vérifié
sans le modèle l'est sans le modèle.

---

## Les dépendances entre chantiers

`PROTOCOLE.md` §8 le dit lui-même : l'ordre des chantiers se lit dans un diagramme ASCII, **aucun
test ne le vérifie**, un script pourrait démarrer 6a avant 2. C'est le seul endroit du dispositif
qui repose sur une lecture et non sur une garde du dépôt — d'où `dependances` dans `config.json`.

Le diagramme de `ROADMAP.md` §3 montre le lot 4 comme une branche sans arrivée, ce qui laisserait
croire qu'il démarre dès le socle. Deux phrases de la même section l'interdisent :

- *« Les lots 3 et 4 sont indépendants et peuvent être menés dans un ordre quelconque »* — le lot 3
  vient après 2 ; 4 lui étant interchangeable, il en vient aussi.
- *« **[Règle] Le lot 2 précède toute interface, sans exception.** »* — et le lot 4 s'appelle
  « Socle d'interface ».

D'où `"4": ["2"]`. Une fois le lot 2 fait, 3 et 4 deviennent éligibles ensemble et le runner prend
le premier dans l'ordre d'`ETAT.md` : c'est bien « un ordre quelconque ».

`node run-cycle.mjs config.json --deps` affiche le graphe résolu et ce qui attend quoi.

---

## La boucle

À chaque tour, le runner recalcule l'état de **tous** les chantiers (les six règles de
`PROTOCOLE.md` §2, dans l'ordre, la première qui s'applique gagne), depuis les **fiches** — jamais
depuis `ETAT.md`, qui est généré et peut être périmé. Puis il prend le premier chantier qui n'est pas
`fait`, dont les dépendances sont `fait`, et qui n'est ni bloqué ni écarté. Son état donne l'action :

| État | Action | Phases |
|---|---|---|
| `à faire` | **decoupe** | PLAN (étape 0 + lecture + tableau) → EXEC (fiche, régénération, commit) |
| `découpé` · `en cours` | **ticket** | PLAN (ne lit que `Lire`) → EXEC (code, tests, fiche, journal, commit) |
| `à vérifier` | **cloture** | une phase : constater le critère, `Critère vérifié : oui`, commit |
| `bloqué` | *contourné* | consigné, puis chantier suivant |

Trois chemins mènent au blocage, tous sur la règle n°1 : le plan le déclare (`TICKET BLOQUÉ : …`),
l'arbitre classe un arbitrage comme *métier* (il exige une formule, un seuil, une règle du RGAA
absents de la documentation), ou l'exécution le signale. Dans les trois cas le runner ne fait pas
implémenter : il consigne le blocage dans la fiche et un constat `MANQUE`/`INCOHERENCE` **avec sa
destination**, puis reprend ailleurs.

---

## Les gardes

Après chaque action. **Dures** — le run s'arrête :

- arbre git non propre (les fichiers du runner exclus), ou aucun commit créé ;
- `npm test` rouge ;
- `npm run etat` ≠ 0 → index périmé, fiche invalide, ou **édition à la main** ;
- `npm run journal` ≠ 0, avec un message distinct pour le **plafond de 200 lignes** ;
- un **fichier protégé** modifié (`CLAUDE.md`, `docs/*.md` hors `JOURNAL.md`, `data/source/**`) ;
- une ligne **retirée** de `docs/suivi/journal/` — le journal est en ajout seul (§7.4).

Les deux contrôles sur les index sont ce qui attrape une édition manuelle d'un fichier généré : les
générateurs étant déterministes (§6), un `1` ne peut vouloir dire que ça.

**Molles** — consignées, affichées, le run continue : constat sans destination · commit touchant
`domain/` **et** `ui/` (§7.8) · plusieurs commits pour un ticket (D3) · divergence entre l'état
affiché par `ETAT.md` et l'état recalculé.

`--verifier [ref]` rejoue ces gardes sur `ref..HEAD` (défaut `HEAD~1`), hors de tout run.

---

## Drapeaux

| | |
|---|---|
| `--dry-run` | l'état, les bloqués, les en-attente, la prochaine action. N'appelle pas `claude`. |
| `--etat` · `--deps` · `--dette` | l'état recalculé · le graphe résolu · l'inventaire des constats |
| `--chantier 5a` · `--only 5a-3` | se limiter à un chantier · à un ticket, puis s'arrêter |
| `--action decoupe` | forcer l'action (rattrapage) |
| `--verifier [ref]` | rejouer les gardes sur un commit |
| `--questions` | les questions auto-répondues, toutes actions |
| `--reprendre 1-4 --motif "…"` | repasser un ticket `bloqué` à `à faire`, après arbitrage. N'appelle pas `claude`, ne commite pas. |
| `--yes` | sans surveillance : ne demande jamais, s'arrête au premier problème |

## Réglages

- `verifierTests` — le runner relance `npm test` lui-même : la seule vérification qui ne repose pas
  sur la parole de l'agent. Laisse à `true`.
- `stopAtChantierEnd: false` — pilote automatique. À `true`, il s'arrête après chaque clôture.
- `maxActionsPerRun: 0` — illimité. Mets `1` ou `2` pour les premiers essais.
- `journalSeuilAlerte: 170` — arrêt avant le plafond de 200.
- `politiqueConstats` — `"traiter-en-tickets"` ou `"reporter"`.
- `disallowedTools` — `git push`, `reset --hard`, `rebase`, `rm -rf` restent interdits quel que soit
  `executionMode`. Le push reste manuel, toujours.

---

## Ce qu'il ne fait pas, exprès

- **Il ne pousse jamais.** `git push origin main` reste ton geste.
- **Il ne tranche aucun arbitrage métier.** Un manque de règle produit un chantier `bloqué` et un
  constat, jamais une valeur inventée.
- **Il ne change le statut d'aucun constat**, ni ne leur donne de destination après coup. `/cloture`
  §4 point 3 parle de « dernière occasion de leur en donner une », mais l'invariant §7.4 et les
  interdictions de `CLAUDE.md` réservent ces champs à l'humain. J'ai pris le plus restrictif :
  l'agent les **nomme** dans son résumé de clôture, `--dette` te les liste, tu tranches. Si tu
  voulais l'inverse, c'est la contradiction dans la documentation qu'il faudrait lever d'abord.
- **Il ne lance jamais `npm run manifeste:maj`.** Si un fichier protégé doit changer, l'agent
  s'arrête et le dit : une modification doit rester un acte délibéré et visible.

---

## Corrections apportées à la relecture

Huit défauts trouvés en éprouvant le runner sur un dépôt de test, dont deux qui auraient tourné en
boucle sans surveillance :

1. `.ticket-logs/` salissait l'arbre git et **bloquait toutes les actions suivantes** — le contrôle
   d'arbre propre exclut désormais les écritures du runner.
2. Un blocage à l'étape 0 n'a **aucune fiche où être consigné** ; la garde « aucun commit créé »
   arrêtait le run là où il devait passer au chantier suivant. Le chantier est maintenant écarté.
3. Un plan contenant `$&` ou `$'` corrompait le prompt d'exécution (substitution `replaceAll`).
4. Le prompt de reprise après limite d'usage perdait ses variables.
5. Le prompt de blocage affichait `{{JOURNAL_INDEX}}` en clair.
6. Un ticket laissé `en cours` par une session interrompue était repris sans que l'agent en soit
   averti — il reçoit désormais une consigne de reprise explicite.
7. Le statut d'un blocage était consigné comme « erreur » dans les logs.
8. `--dette`, l'injection des constats dans l'étape 0 et l'arrêt au seuil du journal n'existaient
   pas : la dette n'était surveillée par personne sur vingt chantiers.
