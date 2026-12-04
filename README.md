# Job Tracker

[![CI](https://github.com/SimonB1203/job-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/SimonB1203/job-tracker/actions/workflows/ci.yml)

**Suivre sa recherche d'emploi au même endroit** : candidatures, entreprises, relances et notes d'entretien, dans un tableau kanban qu'on fait avancer en glissant les cartes.

Application fullstack TypeScript : API REST Fastify + PostgreSQL, frontend React, authentification par sessions, 48 tests d'intégration et intégration continue.

![Tableau kanban des candidatures](docs/screenshots/board.png)

## Fonctionnalités

- **Tableau kanban** *À postuler → Envoyée → Entretien → Offre / Refus*, avec glisser-déposer à la souris, au clavier et au doigt
- **Relances** : badge rouge quand une relance est en retard, orange le jour même, et un bandeau qui les rassemble
- **Recherche** par poste ou entreprise, insensible aux majuscules et aux accents
- **Fiche de candidature** : lien de l'annonce, salaire, dates d'envoi et de relance, notes d'entretien
- **Entreprises** créées à la volée depuis le formulaire, puis gérées sur leur propre page
- **Comptes utilisateurs** : chacun ne voit que ses propres données
- **Mobile** : onglets de statut et changement de statut en un geste, adaptés au tactile

<table>
  <tr>
    <td width="68%"><img src="docs/screenshots/application.png" alt="Fiche d'une candidature avec ses notes" /></td>
    <td width="32%"><img src="docs/screenshots/mobile.png" alt="Tableau sur mobile" /></td>
  </tr>
  <tr>
    <td align="center"><em>Fiche d'une candidature</em></td>
    <td align="center"><em>Version mobile</em></td>
  </tr>
</table>

## Stack technique

| Couche | Technologies |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS, TanStack Query, React Router, dnd-kit |
| Backend | Node.js, Fastify, TypeScript, Zod |
| Base de données | PostgreSQL, Drizzle ORM (migrations versionnées) |
| Tests & qualité | Vitest (tests d'intégration), ESLint, TypeScript strict |
| Outillage | GitHub Actions, Docker Compose, GitHub Codespaces |

```mermaid
flowchart LR
    Browser["Navigateur<br/>React + TanStack Query"] -- "/api (JSON + cookie de session)" --> API["API Fastify<br/>Zod · sessions · argon2"]
    API -- Drizzle ORM --> DB[(PostgreSQL)]
```

## Points techniques

Quelques choix qui vont au-delà d'un CRUD classique :

- **Authentification par sessions, faite à la main** : mots de passe hashés avec **argon2id**, jeton de session aléatoire dans un cookie `httpOnly` + `SameSite=Lax`, et en base **seulement l'empreinte SHA-256 du jeton** (une fuite de la base ne permet pas de voler une session). Même message et même temps de réponse pour un e-mail inconnu et un mauvais mot de passe.
- **Routes protégées par défaut** : toutes les routes métier sont enregistrées dans un bloc qui exige une session. Une ressource d'un autre utilisateur renvoie **404**, pour ne pas révéler son existence.
- **Kanban fiable** : le déplacement d'une carte décale les suivantes **dans une transaction**, et l'interface se met à jour **de façon optimiste**, avec retour en arrière si l'API échoue.
- **Validation de bout en bout** : schémas Zod côté API, erreurs renvoyées dans un format unique et affichées sous le bon champ du formulaire.
- **Tests d'intégration** : 48 tests jouent les requêtes HTTP contre une vraie base PostgreSQL dédiée, vidée avant chaque test. Ils couvrent les cas normaux, la validation, l'isolation entre utilisateurs et le kanban.
- **CI et branche protégée** : vérification des types, tests, lint et build à chaque pull request. `main` n'accepte que des PR dont la CI est verte.
- **Expérience mobile pensée à part** : sur petit écran, le kanban devient des onglets de statut, plutôt que cinq colonnes impossibles à manipuler au doigt.

Les choix sont détaillés dans [docs/architecture.md](docs/architecture.md).

## Démarrer le projet

### Avec GitHub Codespaces (rien à installer)

Sur la page du dépôt : *Code* → *Codespaces* → *Create codespace*. Node et PostgreSQL sont installés automatiquement (configuration dans `.devcontainer/`). Ensuite :

```bash
# Terminal 1 : API
cd api
npx drizzle-kit migrate
npm run db:seed:demo   # compte de démo avec des données : demo@example.com / demopassword
npm run dev

# Terminal 2 : frontend
cd web
npm run dev
```

Ouvrir le port 5173 dans l'onglet *Ports* du Codespace.

### En local

Prérequis : Node.js (version LTS), Docker.

```bash
git clone https://github.com/SimonB1203/job-tracker.git
cd job-tracker
docker compose up -d          # PostgreSQL

cd api
cp .env.example .env
npm install
npx drizzle-kit migrate
npm run db:seed:demo
npm run dev

# Dans un autre terminal
cd web
npm install
npm run dev
```

L'application est sur http://localhost:5173. En développement, Vite redirige les appels `/api` vers l'API (port 3000).

| Commande (dans `api/`) | Effet |
|---|---|
| `npm run db:seed:demo` | Compte de démo avec des candidatures fictives (relancer = remise à zéro) |
| `npm run db:seed` | Compte vide `dev@example.com` / `devpassword` |

## Tests

```bash
cd api
npm test            # 48 tests d'intégration
npm run typecheck   # vérification des types

cd ../web
npm run lint
npm run build       # inclut la vérification des types
```

Les tests utilisent une base dédiée (`tracker_test`), créée et migrée automatiquement sur le même serveur PostgreSQL, et vidée avant chaque test. Un garde-fou refuse de vider une base dont le nom ne contient pas `test`.

## Structure du dépôt

```
job-tracker/
├── api/
│   ├── src/
│   │   ├── db/          # schéma Drizzle, connexion, seeds
│   │   ├── lib/         # authentification, erreurs, vérification de propriété
│   │   ├── routes/      # auth, entreprises, candidatures, notes
│   │   └── schemas/     # validation Zod des requêtes
│   ├── drizzle/         # migrations SQL générées
│   └── test/            # tests d'intégration
├── web/
│   └── src/
│       ├── components/  # kanban, formulaires, fenêtres, composants d'interface
│       ├── lib/         # client HTTP, hooks TanStack Query, dates
│       └── pages/       # pages de l'application
├── docs/                # architecture, modèle de données, API, conventions, roadmap
└── .github/workflows/   # intégration continue
```

## Documentation

- [Architecture et choix techniques](docs/architecture.md)
- [Modèle de données](docs/data-model.md)
- [Spécification de l'API](docs/api.md)
- [Conventions de développement](docs/conventions.md)
- [Roadmap](docs/roadmap.md) : prochaines étapes (rappels par e-mail, statistiques, tests de bout en bout…)

## Auteur

Projet réalisé par **Simon Berthoud** — [GitHub](https://github.com/SimonB1203)
