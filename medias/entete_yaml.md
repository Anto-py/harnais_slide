# L'en-tête YAML

Quelques lignes placées tout en haut d'un fichier Markdown, entre deux lignes `---`. Elles disent ce que contient le fichier, sous une forme qu'un programme sait lire. YAML est le nom de ce format : une clé, un deux-points, une valeur.

## Modèle pour une fiche

Pour tout fichier de `3.connaissances/`, sauf `AGENTS.md`, `CLAUDE.md` et `JOURNAL.md` :

```yaml
---
type: idee
description: "Une phrase qui dit de quoi parle la fiche."
date_created: 2026-01-31
---
```

`type` vaut `methode`, `idee`, `concept`, `outil`, `lecture` ou `source`. Pour `concept`, `lecture` et `source`, qui viennent d'un autre, deux clés s'ajoutent, obligatoires :

```yaml
source: "Inside the Black Box, 1998"
author: "Paul Black et Dylan Wiliam"
```

## Modèle pour une skill

Pour tout `SKILL.md` :

```yaml
---
name: nom_du_dossier
description: "Ce que la skill produit. Se déclenche sur « une phrase que je dirais », ou /nom_du_dossier."
---
```

`name` est le nom exact du dossier de la skill.

## Règles

1. L'en-tête commence à la première ligne du fichier et se referme par `---`.
2. Une clé par ligne, jamais vide.
3. `description`, `source` et `author` sont entre guillemets doubles : sans eux, un deux-points dans la phrase suffit à rendre l'en-tête illisible.
4. Dans le texte entre guillemets, employez les guillemets français (« »).
5. Une date s'écrit `AAAA-MM-JJ`.

En dehors des fichiers visés par ces deux modèles, un fichier peut se passer d'en-tête. S'il en a un, les règles 1, 2 et 5 s'appliquent.
