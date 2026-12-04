# Roadmap

## Phase 0 — Fondations
- [ ] Documentation initiale (README, architecture, modèle de données, API, conventions)
- [x] Décider du comportement à la suppression d'une entreprise (cascade)
- [ ] Dépôt Git, `.gitignore`, `.env.example`
- [ ] PostgreSQL via Docker Compose
- [ ] Projet API (TypeScript, Fastify, Drizzle), ESLint + Prettier
- [ ] Schéma de base de données et première migration

## Phase 1 — API
- [x] Serveur Fastify, gestion des erreurs au format commun
- [x] CRUD des entreprises
- [x] CRUD des candidatures + route `move` pour le kanban
- [x] CRUD des notes
- [x] Tests d'intégration des routes

## Phase 2 — Authentification
- [x] Inscription, connexion, déconnexion
- [x] Sessions par cookie
- [x] Toutes les routes filtrées par utilisateur connecté
- [x] Tests : un utilisateur ne peut pas accéder aux données d'un autre

## Phase 3 — Frontend
- [x] Projet React + Vite + Tailwind
- [x] Pages connexion / inscription
- [x] Liste et formulaire de candidature
- [x] Vue kanban avec glisser-déposer
- [x] Page de détail avec les notes

## Phase 3 bis — Finitions du frontend
- [x] Page Entreprises (liste, ajout, modification, suppression avec nombre de candidatures)
- [x] Modification des notes
- [x] Navigation, page 404, fenêtre de confirmation au style de l'app
- [x] Relances mises en évidence (aujourd'hui / en retard)
- [x] Recherche sur le tableau
- [x] État vide pour un nouveau compte
- [x] Notifications (toasts) et squelettes de chargement
- [x] Kanban utilisable sur mobile
- [x] Titre de l'onglet par page

## Phase 4 — Mise en ligne
- [ ] CI GitHub Actions (lint, tests)
- [ ] Déploiement de l'API et du front
- [ ] Tests de bout en bout (Playwright)
- [ ] README avec lien vers la démo et captures d'écran

## Phase 5 — Fonctions avancées
- [ ] Rappels de relance par e-mail
- [ ] Statistiques (taux de réponse, délais)
- [ ] Analyse d'annonce par IA (extraction du poste, des technos, du salaire)
