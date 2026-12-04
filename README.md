# Job Tracker

[![CI](https://github.com/SimonB1203/job-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/SimonB1203/job-tracker/actions/workflows/ci.yml)

Application web pour suivre sa recherche d'emploi : candidatures, entreprises, relances et notes d'entretien, le tout dans une vue kanban.

> 🚧 Projet en cours de développement — voir la [roadmap](docs/roadmap.md).

## Fonctionnalités

**MVP**
- Créer un compte et se connecter
- Ajouter, modifier et supprimer des candidatures (poste, entreprise, lien de l'annonce, salaire, dates)
- Vue kanban par statut : *À postuler → Envoyée → Entretien → Offre / Refus*, avec glisser-déposer
- Notes rattachées à chaque candidature (préparation, compte-rendu d'entretien…)
- Date de relance par candidature

**Plus tard**
- Rappels par e-mail quand une relance est due
- Statistiques (taux de réponse, délais moyens)
- Analyse d'annonce par IA : extraction automatique du poste, des technos et du salaire

## Stack technique

| Couche | Technologies |
|---|---|
| Frontend | React, Vite, TypeScript, Tailwind CSS |
| Backend | Node.js, Fastify, TypeScript, Zod |
| Base de données | PostgreSQL, Drizzle ORM |
| Tests | Vitest, Playwright |
| Infra | Docker, GitHub Actions |

Les choix sont expliqués dans [docs/architecture.md](docs/architecture.md).

## Démarrage rapide

### Option 1 : GitHub Codespaces (rien à installer)

Sur la page du dépôt : *Code* → *Codespaces* → *Create codespace*. Node et PostgreSQL sont installés automatiquement (configuration dans `.devcontainer/`). Une fois le Codespace prêt :

```bash
# Terminal 1 : API
cd api
npx drizzle-kit migrate
npm run db:seed      # compte dev@example.com / devpassword
npm run dev

# Terminal 2 : frontend
cd web
npm run dev
```

Ouvrir ensuite le port 5173 (onglet *Ports* du Codespace).

### Option 2 : en local

#### Prérequis
- Node.js (version LTS)
- Docker et Docker Compose

#### Installation

```bash
git clone <url-du-repo>
cd job-tracker

# Base de données
docker compose up -d

# API
cd api
cp .env.example .env
npm install
npx drizzle-kit migrate
npm run db:seed
npm run dev

# Frontend (dans un autre terminal)
cd web
npm install
npm run dev
```

L'application est sur http://localhost:5173. En dev, Vite redirige les appels `/api` vers l'API (port 3000).

## Tests

```bash
cd api
npm test
```

Les tests d'intégration tournent contre une base dédiée (`tracker_test`), créée et migrée automatiquement sur le même serveur PostgreSQL que la base de dev. Elle est vidée avant chaque test. Pour utiliser un autre serveur, définir `TEST_DATABASE_URL`.

## Structure du dépôt

```
job-tracker/
├── api/                 # API REST (Fastify)
├── web/                 # Frontend (React)
├── docs/                # Documentation du projet
└── docker-compose.yml   # PostgreSQL en local
```

## Documentation

- [Architecture et choix techniques](docs/architecture.md)
- [Modèle de données](docs/data-model.md)
- [Spécification de l'API](docs/api.md)
- [Conventions de développement](docs/conventions.md)
- [Roadmap](docs/roadmap.md)
