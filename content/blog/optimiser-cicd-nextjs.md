---
title: "Optimiser son pipeline CI/CD pour Next.js"
excerpt: "Comment j'ai réduit le temps de build de 40% en utilisant les runners GitHub Actions auto-hébergés et le cache Docker."
date: 2026-03-12
category: "DevOps"
tags: ["Docker", "CI/CD", "NextJS"]
---

Dans le monde du déploiement continu, chaque seconde compte. Récemment, j'ai été confronté à des temps de build dépassant les 10 minutes sur des projets Next.js complexes. C'est un frein majeur pour l'agilité des équipes.

## Le goulot d'étranglement : Le cache des dépendances

L'analyse a montré que 60% du temps était passé à réinstaller les nodes_modules. En implémentant une stratégie de cache Docker multi-étapes, nous avons réussi à isoler les couches qui ne changent pas souvent.

> L'optimisation n'est pas une option, c'est une nécessité quand on scale une infrastructure DevOps.

En conclusion, le passage à des runners auto-hébergés nous a permis de garder la main sur les performances hardware tout en réduisant drastiquement les coûts liés à GitHub Actions.
