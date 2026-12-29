# Guide des articles

Ce fichier fait foi pour la forme et le ton des articles. Le bot qui les rédige le lit avant d'écrire.

## Format

- Un article = `content/blog/<slug>.md`. Slug en minuscules, sans accent, mots séparés par des tirets.
- Images dans `public/blog-media/<slug>/`, appelées par leur chemin absolu : `![texte alternatif](/blog-media/<slug>/<nom>.svg)`, seules sur leur ligne.
- Markdown et tableaux GFM. Le HTML brut n'est pas affiché.
- Titres de section à partir de `##`. Le titre de l'article vient de l'en-tête, jamais du corps.
- Blocs de code avec leur langage (` ```ts `). Lignes de 80 caractères au plus.

```yaml
---
title: "90 caractères au plus"
excerpt: "200 caractères au plus : le problème et ce qu'on y gagne."
date: 2026-12-29
category: "DevOps"
tags: ["Docker", "CI/CD"] # 1 à 5
draft: true # facultatif : visible en développement, jamais en production
---
```

## Deux lecteurs

1. **Le début parle à un client.** Le problème, qui il touchait, ce que ça coûtait, ce qui a changé. Pas de jargon, ou expliqué en une demi-phrase. Quelqu'un qui s'arrête au premier `##` doit avoir compris l'histoire.
2. **La suite parle à un développeur.** La cause réelle, ce qui a été écarté et pourquoi, la solution avec le code utile, les limites.

Finir sur ce qu'on peut réutiliser ailleurs, pas sur un résumé.

- `deep` : 900 à 1 500 mots, 1 à 3 schémas s'ils aident.
- `short` : 350 à 700 mots, un seul sujet, image facultative.

## Honnêteté

- Chaque fait vient des commits ou d'une correction de Gurkan. Ce qui manque ne s'invente pas : ni chiffre, ni durée, ni motif, ni anecdote, ni citation, ni résultat.
- Un commit montre ce qui a changé, rarement pourquoi. Sans preuve de l'effet sur les utilisateurs, décrire le comportement avant et après, sans parler de conséquences.
- Un chiffre porte son contexte : mesuré où, sur quoi.
- Dire ce qui reste imparfait.

## Ce qui ne sort jamais

- Clé, jeton, mot de passe, adresse IP, nom d'hôte interne, chemin de serveur.
- Donnée personnelle, d'un client ou d'un utilisateur.
- Faille encore ouverte, ou détail qui aide à attaquer un service en ligne.
- Chiffre d'affaires, volume ou prix négocié d'un client.
- Code recopié tel quel d'un dépôt privé : le réécrire en exemple minimal.

## Ton

- Première personne, français, direct. Phrases courtes, verbes concrets.
- Le titre annonce le problème ou le résultat, pas une technologie seule. Pas de clic facile.
- Pas d'emoji, de question rhétorique, de tiret cadratin, de « dans un monde où », « il est important de noter », « plongeons », « en conclusion », ni de « ce n'est pas X, c'est Y ».
- Pas de liste quand une phrase suffit.

## Schémas

Des SVG autonomes, dans le style du site : un écran de vieux logiciel DOS.

- Un `viewBox` de 480 de large, sans `width` ni `height`, étapes empilées de haut en bas : sur un téléphone, il s'affiche en 290 pixels environ. Texte de 20 au moins, donc 36 caractères par ligne au plus.
- Fond `#1428b8`, cadres et texte `#f4f6ff`, texte secondaire `#aab4f0`, accent `#4ff0f0`, point important `#ffe44d`, ombres `#000000`. Rouge `#b3121f` seulement en fond, avec du texte blanc.
- Police `ui-monospace, Menlo, Consolas, 'DejaVu Sans Mono', monospace`. Angles droits, pas de dégradé.
- Interdits : `script`, `style`, `foreignObject`, `image`, `a`, animations, attributs `on*`, toute adresse externe. `href` seulement vers un `#identifiant` du même fichier.
- Un schéma montre ce que le texte dit mal : un flux, un avant/après, un enchaînement dans le temps. Sinon, pas de schéma.
