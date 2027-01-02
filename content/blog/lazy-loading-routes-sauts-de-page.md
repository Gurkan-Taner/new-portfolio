---
title: "Lazy loading des routes : quand il provoque des sauts de page au chargement"
excerpt: "Charger chaque page à part ajoutait une étape visible : squelette, logo absent, pied de page qui saute. J'ai regroupé les pages client et réservé la place du contenu."
date: 2027-01-02
category: "Performance web"
tags:
  - "React"
  - "Lazy loading"
  - "CLS"
  - "Performance"
---

Sur Caméra Père Noël, on envoie une photo de son salon et on reçoit des images de Noël avec le Père Noël dedans. Le site s'affichait en plusieurs temps : un écran d'attente identique pour toutes les pages, un logo absent au départ, puis le vrai contenu. À son arrivée, le pied de page changeait de place.

Ce genre de saut se mesure avec le CLS, un score de stabilité visuelle : plus il est bas, moins la page bouge. Google fixe la limite du « bon » à 0,1. Le site était à 0,12.

J'ai supprimé l'écran intermédiaire. Les pages destinées aux clients arrivent maintenant avec le reste de l'application, le logo est demandé dès le début et la place du contenu est réservée.

## Un second téléchargement après le premier

Chaque page était chargée avec `lazy()` de React, donc placée dans son propre fichier JavaScript. L'intérêt est connu : ne télécharger que le code de la page demandée.

Le coût se voit à la première visite. Le navigateur télécharge le bundle principal, l'exécute, affiche l'en-tête et le pied de page, puis découvre qu'il lui manque le code de la page. Il lance alors un second téléchargement. Pendant ce temps, `Suspense` affiche son `fallback`, ici un squelette générique qui n'avait pas les dimensions de la page à venir.

Un préchargement existait déjà : deux pages probables étaient demandées après deux secondes, et leurs liens déclenchaient le chargement au survol ou au focus. Ce mécanisme aide pour la navigation suivante. Il ne peut rien pour la page sur laquelle on arrive, puisqu'il démarre une fois l'application lancée. Je l'ai retiré avec le reste.

## Garder à part ce que le client n'ouvre pas

Les pages client sont redevenues des imports ordinaires. Seule l'administration reste dans un fichier séparé : les clients n'ont pas à télécharger son code.

```tsx
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import Order from './screens/Order';
import Profile from './screens/Profile';

const BackOffice = lazy(() => import('./screens/BackOffice'));

export function Screens() {
  return (
    <Suspense fallback={null}>
      <Routes>
        <Route path="/order" element={<Order />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/back-office" element={<BackOffice />} />
      </Routes>
    </Suspense>
  );
}
```

Les pages client n'attendent plus de second fichier : j'ai supprimé le squelette générique et mis le `fallback` à `null`, y compris pour l'administration.

## Logo et pied de page

Dans une application rendue côté client, le navigateur ne découvre une image qu'au moment où React crée la balise. Une ligne dans le HTML permet de la demander plus tôt :

```html
<link
  rel="preload"
  as="image"
  href="/brand.webp"
  fetchpriority="high"
/>
```

Pour le pied de page, la zone de contenu occupe désormais au moins la hauteur de l'écran :

```tsx
<main className="min-h-dvh flex-1">{children}</main>
```

Le pied de page commence donc sous la partie visible à l'arrivée. Si le contenu met un instant à se remplir, il ne se déplace plus sous les yeux du visiteur.

Dernier détail : la page de compte était plus large que celle de connexion. Elles ont maintenant la même largeur, ce qui évite un changement de gabarit entre les deux.

## Ce que ce choix coûte

Le bundle principal est plus lourd, et chaque visiteur télécharge le code de pages qu'il n'ouvrira peut-être pas. Modifier une seule page client oblige aussi à retélécharger ce bundle. Sur une page courte, il faut faire défiler pour atteindre le pied de page. Enfin, l'administration affiche une zone vide pendant son propre chargement.

Ce compromis convient à un site qui a peu de pages client. Avec des dizaines d'écrans ou une bibliothèque lourde utilisée à un seul endroit, le découpage reprend l'avantage.

## La règle que je garde

Je découpe selon le public ou le poids, plutôt que par réflexe à chaque route. Un écran réservé à l'équipe ou un éditeur volumineux mérite son fichier. Une page sur laquelle un client peut arriver directement a sa place dans le premier téléchargement, tant que le bundle reste raisonnable.

Quand un morceau reste chargé à part, son espace se réserve avant son arrivée. Un squelette n'évite le saut que s'il a la taille de ce qu'il remplace.

Gurkan
