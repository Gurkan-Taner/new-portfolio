---
title: "Laisser un agent IA exécuter du code sans lui confier la clé de mon compte Claude"
excerpt: "Mon agent lance du code que je n'ai pas relu. Le jeton de mon abonnement Claude reste dehors : un petit proxy l'ajoute au dernier moment, et seulement pour appeler le modèle."
date: 2026-12-29
category: "DevOps"
tags: ["Docker", "Claude Code", "Sécurité", "Node.js"]
---

J'ai un bot qui fait travailler Claude Code sur des projets : il lit les fichiers, les modifie, installe des dépendances et lance des commandes. Personne ne valide chaque commande, donc tout se passe dans un bac à sable, un conteneur Docker jetable séparé du reste du serveur.

Il restait un problème dans la boîte elle-même. Pour travailler, l'agent a besoin du jeton de mon abonnement Claude, la clé qui permet d'agir avec mon compte. Or le même conteneur exécute du code écrit par un modèle et des paquets téléchargés sur Internet. Un seul d'entre eux, malveillant ou simplement mal écrit, qui mettrait la main sur cette clé, et elle pourrait partir ailleurs et servir à quelqu'un d'autre, en consommant ce que je paie.

Le jeton n'entre désormais plus dans le conteneur. L'agent travaille avec un faux, et le vrai est ajouté à l'extérieur, au moment où la demande part vers Claude. Un code qui fouille le conteneur n'y trouve rien qui ait de la valeur ailleurs.

## Ce que faisait la première version

Ma première version passait le jeton au conteneur dans une variable d'environnement, avec `CLAUDE_CODE_SUBPROCESS_ENV_SCRUB=1`. Ce réglage de Claude Code retire les identifiants de l'environnement des commandes que l'agent lance, donc du shell qui exécute le code du projet et ses paquets.

C'est une protection utile, mais le secret reste dans le conteneur, détenu par le processus `claude` qui tourne à côté du code non fiable. Toute la sécurité repose alors sur la cloison entre les deux. La version actuelle suit une règle plus stricte : le jeton n'entre jamais dans le bac à sable, donc rien ne peut l'y lire.

![Avant, le vrai jeton est dans le conteneur. Après, le conteneur n'a qu'un faux jeton et le vrai reste dans le bot.](/blog-media/jeton-claude-hors-du-bac-a-sable/avant-apres.svg)

## Un proxy qui détient la clé

Le principe est celui d'un proxy d'identification. Le bot, hors du conteneur, ouvre un petit serveur HTTP. Il reçoit les demandes de l'agent, retire les en-têtes d'identification, pose le vrai jeton et transmet à l'API.

Ce serveur écoute sur un socket Unix, c'est-à-dire un fichier qui sert de point de connexion entre deux programmes. Aucun port réseau n'est ouvert, et je monte ce seul fichier dans le conteneur. Chaque exécution a son propre socket, créé dans un dossier temporaire et détruit à la fin, même si la tâche échoue.

Voici le motif, réduit à l'essentiel et réécrit pour l'article :

```js
import { createServer } from 'node:http';
import { request } from 'node:https';

const ALLOWED = /^\/v1\/messages(\/count_tokens)?$/;
const DROPPED = ['host', 'authorization', 'x-api-key', 'cookie',
  'proxy-authorization', 'connection', 'transfer-encoding'];

export function startProxy(token, socketPath, send = request) {
  const server = createServer((req, res) => {
    const path = req.url.split('?')[0];
    if (req.method !== 'POST' || !ALLOWED.test(path)) {
      return res.writeHead(403).end();
    }
    const headers = { ...req.headers };
    for (const name of DROPPED) delete headers[name];
    headers.authorization = `Bearer ${token}`;

    const target = { host: 'api.anthropic.com', method: 'POST',
      path: req.url, headers };
    const call = send(target, (answer) => {
      res.writeHead(answer.statusCode, answer.headers);
      answer.pipe(res);
      answer.on('error', () => res.destroy());
    });
    call.on('error', () => res.destroy());
    res.on('close', () => call.destroy());
    req.pipe(call);
  });
  server.listen(socketPath);
  return server;
}
```

La réponse est renvoyée au fil de l'eau avec `pipe`, sans attendre qu'elle soit complète. Le corps de la demande suit le même chemin vers l'API. Le proxy n'a besoin de comprendre ni l'un ni l'autre : il décide sur la méthode et le chemin, puis change l'identité.

Retirer les en-têtes entrants compte autant qu'ajouter le bon. Le conteneur ne doit pas pouvoir choisir avec quelle clé, ni avec quel cookie, sa demande arrive chez le fournisseur.

## Refuser tout le reste

Masquer le jeton ne suffit pas. Si le proxy transmettait n'importe quelle requête, le code du conteneur n'aurait plus besoin de voler la clé : il lui suffirait de demander au proxy de s'en servir pour lui.

Un jeton de compte peut faire davantage qu'appeler le modèle. Le proxy fonctionne donc avec une liste d'autorisations : la méthode `POST`, sur l'envoi de messages et le comptage de tokens. Tout le reste reçoit une erreur 403 sans jamais atteindre l'API.

Le test automatique vérifie les deux côtés avec une fausse API. Une demande de message arrive bien, avec le vrai jeton et sans la clé envoyée par le client. Une lecture, une demande de création de clé d'API, un accès aux fichiers et un chemin contenant `..` sont refusés. La fausse API n'a reçu qu'une seule requête, et après la fermeture le socket ne répond plus.

Le chemin est comparé en entier, du début à la fin. Une règle du type « commence par `/v1/messages` » aurait laissé passer des adresses que je n'avais pas prévues.

## Faire parler Claude Code à un socket

Côté conteneur, il reste un détail : le CLI attend une adresse HTTP, et je n'ai qu'un fichier. Un relais de quelques lignes fait la traduction. Il écoute en local dans le conteneur, recopie les octets vers le socket, puis lance `claude` avec `ANTHROPIC_BASE_URL` pointé sur lui.

```js
import { spawn } from 'node:child_process';
import { connect, createServer } from 'node:net';

const relay = createServer((client) => {
  const upstream = connect(process.env.MODEL_SOCKET);
  client.on('error', () => upstream.destroy());
  upstream.on('error', () => client.destroy());
  client.pipe(upstream).pipe(client);
});

relay.listen(0, '127.0.0.1', () => {
  const url = `http://127.0.0.1:${relay.address().port}`;
  const child = spawn('claude', process.argv.slice(2), {
    stdio: 'inherit',
    env: { ...process.env, ANTHROPIC_BASE_URL: url },
  });
  child.on('error', () => process.exit(127));
  child.on('exit', (code) => process.exit(code ?? 1));
});
```

Le relais ne connaît aucun secret et ne prend aucune décision. Le modifier depuis l'intérieur n'apporte rien, puisque le filtrage se fait de l'autre côté.

Au lancement, le conteneur reçoit le socket et le faux jeton :

```bash
docker run --rm \
  --mount type=bind,source="$SOCKET",target=/run/model.sock \
  --env MODEL_SOCKET=/run/model.sock \
  --env CLAUDE_CODE_OAUTH_TOKEN="$FAKE_TOKEN" \
  my-sandbox relay.mjs --print "..."
```

L'exemple suppose que l'image a `node` pour point d'entrée et contient `relay.mjs` et le CLI `claude`. L'utilisateur du conteneur doit aussi avoir le droit d'écrire sur le socket.

Le faux jeton a la forme d'un vrai, pour que le CLI l'accepte et démarre. En dehors de ce montage, il ne vaut rien. Le vrai, lui, ne figure ni dans les arguments, ni dans l'environnement, ni dans l'entrée transmis au conteneur. Côté bot, s'il apparaissait malgré tout dans un message d'erreur, il est masqué avant que l'erreur remonte.

![La demande passe par le relais, le socket puis le proxy, qui ajoute le jeton. Les autres routes reçoivent une erreur 403.](/blog-media/jeton-claude-hors-du-bac-a-sable/trajet-requete.svg)

## Les limites

Ce montage protège le secret. Il n'en supprime pas l'usage : tant que la tâche tourne, ce qui s'exécute dans le conteneur peut passer par le relais et appeler le modèle. L'accès se ferme avec l'exécution et il est limité aux routes autorisées, mais il existe.

Il ne protège aussi que ce jeton. Tout ce que vous montez ou injectez d'autre dans le conteneur demande sa propre réponse. Enfin, le proxy devient la pièce de confiance, puisqu'il détient la clé et traite des requêtes venues d'un environnement hostile. Il a intérêt à rester assez petit pour être relu en entier.

## Ce que vous pouvez reprendre

Le motif s'applique dès qu'un code peu fiable doit utiliser un service protégé : un agent, un job de CI qui lance des dépendances tierces, un plugin. Gardez le secret du côté que vous maîtrisez, donnez à l'autre côté un accès qui disparaît avec la tâche, et énumérez les appels permis au lieu de ceux qui sont interdits. Ajoutez un test qui cherche le vrai secret dans tout ce que vous transmettez au bac à sable : le mien échoue si le jeton y apparaît.
