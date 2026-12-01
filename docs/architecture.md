# Architecture

## Vue d'ensemble

```
┌──────────────┐   HTTP/JSON    ┌──────────────┐      SQL      ┌──────────────┐
│  Frontend    │ ─────────────► │     API      │ ────────────► │  PostgreSQL  │
│ React + Vite │ ◄───────────── │   Fastify    │ ◄──────────── │              │
└──────────────┘  cookie session└──────────────┘    Drizzle    └──────────────┘
```

Le frontend et l'API sont deux applications séparées dans le même dépôt (`web/` et `api/`). Le frontend ne parle jamais directement à la base de données : tout passe par l'API.

## Choix techniques

| Choix | Pourquoi |
|---|---|
| **TypeScript partout** | Un seul langage pour le front et le back, typage qui attrape les erreurs tôt. Très demandé sur le marché. |
| **Front et back séparés** (plutôt que Next.js fullstack) | Oblige à concevoir une vraie API, plus proche de ce qu'on trouve en entreprise. |
| **Fastify** | Framework Node rapide, bien typé, bon écosystème de plugins. |
| **Zod** | Validation des entrées de l'API ; les types TypeScript sont déduits des schémas. |
| **PostgreSQL** | Base relationnelle standard ; les données (utilisateurs → entreprises → candidatures → notes) sont naturellement relationnelles. |
| **Drizzle ORM** | Proche du SQL, léger, migrations générées depuis le schéma TypeScript. |
| **Sessions par cookie** (httpOnly) | Plus simple et plus sûr qu'un JWT stocké côté navigateur pour une app web classique. |
| **Docker Compose** | Base de données locale identique pour tout le monde, en une commande. |

## Organisation de l'API

```
api/src/
├── server.ts          # Création du serveur, enregistrement des plugins et routes
├── db/
│   ├── schema.ts      # Schéma Drizzle (tables, enums)
│   └── index.ts       # Connexion à la base
├── routes/            # Une fichier par ressource (auth, companies, applications, notes)
├── schemas/           # Schémas Zod de validation des requêtes
└── lib/               # Utilitaires (hash de mot de passe, gestion des erreurs…)
```

Principe : une route valide l'entrée (Zod), vérifie que l'utilisateur a le droit d'accéder à la ressource, fait la requête en base, renvoie du JSON.

## Sécurité (règles de base)

- Mots de passe hashés (argon2 ou bcrypt), jamais stockés en clair.
- Chaque requête filtre sur l'utilisateur connecté : un utilisateur ne peut jamais lire ou modifier les données d'un autre.
- Toutes les entrées sont validées côté serveur, même si le front valide déjà.
- Les secrets (URL de la base, clé de session) sont dans `.env`, jamais commités.

## Environnements

| Environnement | Base de données | Remarque |
|---|---|---|
| Local | PostgreSQL via Docker Compose | `npm run dev` avec rechargement automatique |
| Tests | Base de test dédiée | Réinitialisée avant les tests d'intégration |
| Production | À définir (Railway, Fly.io…) | Déployé via GitHub Actions |
