---
title: "Stripe Checkout refusait la session : Managed Payments actif sur un compte neuf"
excerpt: "Une option active par défaut bloquait la création du paiement, et mon API classait l'erreur comme une simple saisie invalide. Voici comment j'ai corrigé les deux."
date: 2026-12-31
category: "Paiement"
tags:
  - "Stripe"
  - "NestJS"
  - "TypeScript"
  - "Gestion d'erreurs"
---

Sur un site de vente en ligne que je développe, le paiement passe par Stripe Checkout : mon serveur demande à Stripe d'ouvrir une page de paiement, puis le client y saisit sa carte. Stripe refusait cette demande. Sans page de paiement, pas de commande possible.

Le refus venait d'une option active par défaut sur les nouveaux comptes Stripe, Managed Payments. Avec elle, Stripe devient le vendeur officiel à la place du commerçant. Or, sur ce site, le vendeur, c'est nous : les conditions de vente le prévoient et les remboursements se font depuis notre administration.

Un second défaut compliquait le diagnostic. Mon serveur traitait ce refus comme une erreur de saisie du client, sans rien enregistrer. Désormais, l'option est désactivée pour chaque paiement, et toute erreur Stripe qui remonte jusqu'au serveur est enregistrée et signalée.

## Une option qui change le vendeur

Managed Payments fait de Stripe le *merchant of record*, c'est-à-dire le vendeur au sens juridique. Ce rôle ne correspondait pas au site, et ma demande de session, écrite pour un Checkout classique, était rejetée.

La correction tient en une ligne, à la création de la session :

```ts
const session = await stripe.checkout.sessions.create({
  mode: 'payment',
  // Nous restons le vendeur : pas de Managed Payments.
  managed_payments: { enabled: false },
  line_items: items,
  success_url: successUrl,
});
```

Mettre ce choix dans le code a un avantage : il ne dépend plus du réglage par défaut du compte. Il est aussi relu et testé avec le reste. Un test vérifie que le paramètre part bien dans la demande.

## Un 400 qui accusait le mauvais coupable

L'API utilise un filtre d'exceptions global, qui transforme chaque erreur en réponse HTTP. Pour les erreurs de Fastify, il lit la propriété `statusCode` : un JSON mal formé donne un 400, un corps trop volumineux un 413.

Les erreurs du SDK Stripe portent elles aussi un `statusCode`. Quand Stripe rejette une demande, il vaut 400. Mon filtre le reprenait tel quel et répondait `VALIDATION_ERROR`, comme si le client avait mal rempli un champ. Les erreurs de cette famille étant considérées comme normales, celle-ci n'était ni loguée ni envoyée à Sentry, l'outil qui me signale les pannes.

Ce 400 concernait pourtant l'échange entre mon serveur et Stripe. Vu du navigateur, la demande était correcte et la panne était chez moi. Le filtre teste donc le type de l'erreur avant de lire son statut :

```ts
function httpStatusOf(error: unknown): number {
  // Le statut de Stripe décrit notre appel,
  // pas la requête du client.
  if (error instanceof Stripe.errors.StripeError) return 500;
  if (error instanceof HttpException) return error.getStatus();

  const status = (error as { statusCode?: unknown })?.statusCode;
  return typeof status === 'number' ? status : 500;
}
```

L'erreur suit alors le chemin des pannes internes : réponse 500 `INTERNAL`, log, puis Sentry. Un test simule un rejet de Stripe avec un statut 400 et vérifie que l'API répond bien 500.

## Les limites

Les tests remplacent Stripe par un simulacre. Ils prouvent que j'envoie le bon paramètre et que je traduis bien l'erreur, mais ils ne diraient rien d'un nouveau réglage par défaut côté Stripe. Seul un appel réel, avec le compte concerné, peut le révéler.

La règle « toute erreur Stripe vaut 500 » est aussi volontairement large. Elle convient à Checkout, car les refus de carte sont gérés sur la page de Stripe. Une API qui confirme elle-même les paiements devrait traiter `StripeCardError` à part : une carte refusée n'est pas une panne du serveur.

## À réutiliser ailleurs

Le piège du statut existe avec tout service tiers dont le SDK expose un `statusCode` ou un `status`. Un filtre global qui lit cette propriété sans regarder d'où vient l'erreur finit par renvoyer au client les fautes du serveur. Il vaut mieux reconnaître les erreurs des fournisseurs en premier, les loguer, puis choisir soi-même le statut à renvoyer.

Même prudence pour les autres options d'un compte tiers : quand un réglage par défaut touche au rôle juridique ou à l'argent, mieux vaut l'écrire explicitement dans l'appel.
