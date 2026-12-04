# Modèle de données

## Schéma relationnel

```
users 1 ──── * sessions
users 1 ──── * companies 1 ──── * applications 1 ──── * notes
  │                                    ▲
  └──────────────── 1 ──── * ──────────┘
```

Un utilisateur possède ses entreprises et ses candidatures. Une candidature est liée à une entreprise et peut avoir plusieurs notes.

## Tables

### `users`

| Colonne | Type | Contraintes |
|---|---|---|
| id | serial | clé primaire |
| email | text | non nul, unique |
| password_hash | text | non nul |
| name | text | |
| created_at | timestamp | non nul, défaut `now()` |

### `sessions`

| Colonne | Type | Contraintes |
|---|---|---|
| id | text | clé primaire — empreinte SHA-256 du jeton du cookie (le jeton n'est jamais stocké) |
| user_id | integer | non nul, → `users.id`, suppression en cascade |
| expires_at | timestamp | non nul — 30 jours, prolongé à l'usage |
| created_at | timestamp | non nul, défaut `now()` |

Index : `sessions (user_id)`.

### `companies`

| Colonne | Type | Contraintes |
|---|---|---|
| id | serial | clé primaire |
| user_id | integer | non nul, → `users.id`, suppression en cascade |
| name | text | non nul |
| website | text | |
| location | text | |
| created_at | timestamp | non nul, défaut `now()` |

### `applications`

| Colonne | Type | Contraintes |
|---|---|---|
| id | serial | clé primaire |
| user_id | integer | non nul, → `users.id`, suppression en cascade |
| company_id | integer | non nul, → `companies.id`, suppression en cascade |
| position | text | non nul — intitulé du poste |
| job_url | text | lien vers l'annonce |
| status | `application_status` | non nul, défaut `wishlist` |
| salary | text | fourchette libre, ex. « 85–95k CHF » |
| applied_at | date | date d'envoi de la candidature |
| follow_up_at | date | date de relance prévue |
| sort_order | integer | non nul, défaut 0 — ordre dans la colonne du kanban |
| created_at | timestamp | non nul, défaut `now()` |
| updated_at | timestamp | non nul, défaut `now()`, mis à jour à chaque modification |

### `notes`

| Colonne | Type | Contraintes |
|---|---|---|
| id | serial | clé primaire |
| application_id | integer | non nul, → `applications.id`, suppression en cascade |
| content | text | non nul |
| created_at | timestamp | non nul, défaut `now()` |

## Enum `application_status`

| Valeur | Colonne du kanban |
|---|---|
| `wishlist` | À postuler |
| `applied` | Envoyée |
| `interview` | Entretien |
| `offer` | Offre |
| `rejected` | Refus |

## Index

- `applications (user_id, status, sort_order)` : chargement du kanban.
- `companies (user_id, name)` : recherche d'entreprise à la saisie.

## Décisions

- **Suppression d'une entreprise** : ses candidatures sont supprimées aussi (`cascade`), et leurs notes avec elles. Une candidature n'a pas de sens sans son entreprise. Comme l'action est destructrice, le frontend doit demander une confirmation en indiquant le nombre de candidatures qui seront supprimées.

## Questions ouvertes

- **Salaire** : texte libre pour l'instant. Passer à `salary_min` / `salary_max` + devise si on veut faire des statistiques.
- **Historique des statuts** : une table `status_changes` permettrait de calculer les délais (candidature → réponse). Utile pour les statistiques, pas nécessaire pour le MVP.
