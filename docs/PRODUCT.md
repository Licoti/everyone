# PRODUCT.md — Cadrage produit

> **Statut : source de vérité.**
> Ce document définit ce qu'est le produit, pour qui, et ce qu'il ne fait pas.
> Il tranche les arbitrages de périmètre. Il ne décrit ni les écrans, ni l'architecture.

Documents liés : `DOMAIN.md` (règles métier), `SCORING.md` (calculs), `AUDIT_FLOW.md`
(parcours).

---

## 1. Le problème

L'accessibilité numérique est une obligation légale assortie de sanctions. Les organismes
concernés doivent auditer leurs services et publier une déclaration de conformité.

Trois constats motivent ce produit.

**L'audit est long et manuel.** Le RGAA compte 106 critères et 258 tests, à dérouler sur
chaque page d'un échantillon. La majorité des critères ne sont pas automatisables. Un audit
complet représente plusieurs semaines de travail.

**Les outils automatiques ne mesurent pas la conformité.** Ils couvrent environ un quart des
critères. Les solutions qui promettent un taux de conformité instantané produisent des mesures
non fiables — surévaluant les sites non conformes, sous-évaluant les sites conformes. Le
résultat est une **illusion de conformité** : l'organisme croit son site meilleur qu'il n'est.

**L'outillage de saisie manque.** Entre l'outil automatique qui ment et le tableur qu'on
remplit à la main, il n'existe pas d'outil qui accompagne correctement un audit manuel :
présenter les critères, recueillir les résultats, calculer selon la méthode officielle,
produire les livrables.

---

## 2. La proposition

**Un outil de saisie d'audit d'accessibilité, local, qui applique la méthode du référentiel
sans la déformer.**

Il présente les critères, recueille les décisions de l'auditeur, documente les constats,
calcule la conformité selon les formules normatives, et produit les livrables attendus.

Il n'analyse pas le site. C'est l'auditeur qui teste ; l'outil structure, calcule et restitue.

**Ce qui le distingue :**

- **Il calcule juste.** Les deux taux du RGAA, avec leurs formules exactes, sans pondération
  inventée. Le calcul est documenté et reproductible.
- **Il refuse de mentir.** Pas de taux affiché sur un audit incomplet. Pas de critère écarté
  en silence. Chaque exclusion de la base de calcul est motivée et visible.
- **Il explique.** À chaque alerte : ce qui est constaté, pourquoi c'est un problème, quoi
  faire. L'utilisateur comprend le référentiel en s'en servant.
- **Il reste local.** Les données de l'audit ne quittent pas le navigateur sans action
  explicite.

---

## 3. Utilisateur cible

**Une personne chargée d'évaluer l'accessibilité d'un service numérique, avec une connaissance
partielle du référentiel.**

Ni expert certifié, ni novice complet : quelqu'un qui sait ce qu'est l'accessibilité, à qui on
demande de mesurer où en est un site, et qui n'a pas trois mois pour se former au RGAA.

Profils typiques : référent accessibilité, développeur, product owner, chargé de qualité,
consultant en début de spécialisation.

**Conséquence produit majeure.** L'outil ne peut pas supposer que l'utilisateur sait ce qu'il
fait. Il doit expliquer ce qu'il demande, signaler ce qui manque, et rendre visible ce qui
affecte le résultat. Un outil pensé pour des experts se contenterait d'un tableau de saisie ;
celui-ci ne le peut pas.

**Ce que l'outil ne fait pas pour autant :** il ne bloque pas, ne condescend pas, ne se
substitue pas au jugement. L'auditeur décide ; l'outil éclaire.

---

## 4. Positionnement

**L'auto-évaluation est une modalité légale reconnue.** Le RGAA prévoit explicitement que
l'audit puisse être mené par l'organisme lui-même. Les exigences portent sur la fiabilité de
l'évaluation et la représentativité de l'échantillon, pas sur l'identité de l'auditeur.

**Le produit couvre donc un gradient**, et sa valeur est de rendre la position de
l'utilisateur lisible à tout moment :

```
Regarder où on en est
        ↓  échantillon libre, audit partiel
        ↓  → rapport indicatif, portée explicitée
Mesurer sérieusement
        ↓  échantillon représentatif, audit complet
        ↓  → rapport d'audit exploitable
Publier
           + métadonnées de déclaration
           → export de déclaration d'accessibilité
```

**Principe.** L'outil n'interdit rien et ne préjuge de rien. Il indique en permanence où se
situe l'utilisateur sur ce gradient et ce qui manque pour passer à l'étape suivante. La portée
d'un résultat dépend de la qualité de l'audit, jamais d'une posture de l'outil.

**Seule exception :** l'export de déclaration d'accessibilité est conditionné (`SCORING.md`
§10.3). C'est le seul livrable à portée juridique, et le seul endroit où l'outil est
intransigeant.

---

## 5. Principes produit

Ces principes arbitrent les conflits. En cas de tension entre deux exigences, ils tranchent.

**1. La justesse prime sur l'ergonomie.** Si simplifier la saisie fausse le calcul, on ne
simplifie pas. On explique mieux.

**2. Rien ne sort du calcul en silence.** Toute exclusion est un acte explicite, motivé,
attribuable, visible dans le rapport.

**3. Un chiffre n'est jamais affiché sans son interprétation.** Un taux seul se retient et se
capture. Il s'accompagne toujours de sa base de calcul et de sa portée.

**4. Progression et conformité ne se confondent pas.** Deux mesures distinctes, jamais dans le
même composant.

**5. L'outil explique ses alertes.** Constat, raison, action. Jamais une alerte sèche.

**6. Les données appartiennent à l'utilisateur.** Locales par défaut, exportables, jamais
transmises sans action explicite.

**7. La méthodologie prime sur les fonctionnalités.** Devant toute décision : *est-ce que ça
aide réellement l'auditeur à réaliser, comprendre et documenter son audit ?* Sinon, on ne le
fait pas.

---

## 6. Périmètre V1

Ce que l'utilisateur doit pouvoir faire :

| # | Capacité |
|---|---|
| 1 | Créer un audit, définir le site et le contexte |
| 2 | Constituer un échantillon de pages, guidé par les règles du référentiel |
| 3 | Rattacher des pages à un processus |
| 4 | Renseigner le contexte de chaque page (aide à l'applicabilité) |
| 5 | Renseigner les métadonnées techniques (technologies, base de référence, outils) |
| 6 | Parcourir les critères, avec leurs tests et explications |
| 7 | Statuer sur chaque critère pour chaque page (`C` / `NC` / `NA` / `NT`) |
| 8 | Motiver et justifier chaque `NA` |
| 9 | Documenter un constat : anomalie, recommandation, preuves |
| 10 | Suivre sa progression, distincte de la conformité |
| 11 | Consulter la fourchette de conformité en cours d'audit |
| 12 | Obtenir les deux taux et l'état de conformité une fois l'audit complet |
| 13 | Consulter un rapport : vue globale, par critère, par page |
| 14 | Sauvegarder localement, exporter, réimporter |
| 15 | Exporter un rapport d'audit |
| 16 | Exporter une déclaration d'accessibilité, si les conditions sont réunies |

**Référentiel V1 : RGAA uniquement.** Le WCAG n'est pas un mode d'audit alternatif — c'est le
corpus que le RGAA décline en méthode opérationnelle. Proposer « auditer en WCAG » reviendrait
à demander à l'utilisateur d'improviser sa méthodologie. L'architecture doit néanmoins
permettre d'ajouter un référentiel ultérieurement (`DOMAIN.md` §13).

---

## 7. Hors périmètre V1

Ne pas développer. Ne pas rendre structurellement impossible.

| Exclu | Motif |
|---|---|
| Analyse automatique du site audité | L'outil n'interagit pas avec le site (choix d'architecture) |
| Crawler, détection automatique de pages | Idem |
| Tests automatisés (axe-core ou équivalent) | Exigerait une extension navigateur |
| Analyse par IA | Non fiable à ce jour pour la conformité |
| Mode d'audit WCAG autonome | Voir §6 |
| Vue WCAG dérivée d'un audit RGAA | Utile, non prioritaire |
| Ré-audit, comparaison entre campagnes | Le modèle doit le permettre |
| Plan de correction priorisé | Fort potentiel, V2 |
| Bibliothèque de recommandations pré-rédigées | Générique = souvent faux, vieillit mal |
| Comptes, collaboration, synchronisation | Contraire au local-first V1 |
| Audit d'éco-conception | V2 |
| Facturation, multi-tenant, administration | Hors sujet |

---

## 8. Critères de réussite

Le produit réussit si :

1. un auditeur mène un audit complet de bout en bout sans quitter l'outil ;
2. le taux calculé est identique à celui de la grille officielle sur les mêmes données ;
3. l'utilisateur peut expliquer son taux, critère par critère, page par page ;
4. il retrouve trois semaines plus tard **pourquoi** il a statué ainsi ;
5. il ne peut pas produire involontairement un chiffre plus flatteur que la réalité ;
6. il comprend mieux le référentiel après usage qu'avant.

Le point 5 est le plus important : c'est la raison d'être du produit face aux outils
existants. Le point 2 en est la vérification.

---

## 9. Au-delà de la V1

La plateforme peut à terme regrouper plusieurs outils de qualité numérique : audit
d'éco-conception, guides de bonnes pratiques, ressources pédagogiques.

**Contrainte d'architecture unique :** ne pas rendre ces ajouts inutilement coûteux. Aucune
anticipation fonctionnelle n'est attendue en V1 — pas de couche d'abstraction spéculative, pas
de généralisation prématurée.

**Échéance connue : le RGAA 5, prévu fin 2026** (`REFERENTIELS.md` §6.1). Il élargira le champ
aux applications mobiles et aux documents bureautiques, intégrera les WCAG 2.2 et reformulera
les critères. Aucune préparation technique n'est justifiée tant que le corpus n'est pas publié.
En revanche, l'arrivée d'une nouvelle version fera naître un besoin produit réel : **expliquer
aux utilisateurs ce qui change, quelle version choisir, et ce que devient un audit en cours**.
C'est du contenu, pas de l'architecture.

---

## 10. Journal

| Date | Modification |
|---|---|
| — | Création. Positionnement révisé après vérification en source primaire : l'auto-évaluation est légale, le produit couvre un gradient jusqu'à la déclaration. |
