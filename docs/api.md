# Spécification de l'API

Base : `/api`. Toutes les réponses sont en JSON. Sauf mention contraire, les routes demandent d'être connecté (cookie de session).

## Conventions

- Champs JSON en `camelCase` (`followUpAt`), colonnes SQL en `snake_case`.
- Dates au format ISO 8601 (`2026-12-01`, `2026-12-01T10:30:00Z`).
- Une ressource qui appartient à un autre utilisateur renvoie **404** (et non 403), pour ne pas révéler qu'elle existe.

### Format des erreurs

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Le champ position est requis",
    "details": [{ "field": "position", "issue": "required" }]
  }
}
```

| Code HTTP | Usage |
|---|---|
| 400 | Données invalides |
| 401 | Non connecté |
| 404 | Ressource introuvable (ou appartenant à un autre utilisateur) |
| 409 | Conflit (ex. e-mail déjà utilisé) |
| 500 | Erreur serveur |

## Authentification

| Méthode | Route | Description | Connexion requise |
|---|---|---|---|
| POST | `/auth/register` | Créer un compte `{ email, password, name? }` | Non |
| POST | `/auth/login` | Se connecter `{ email, password }` → pose le cookie | Non |
| POST | `/auth/logout` | Se déconnecter : supprime la session et le cookie | Non (sans effet si pas connecté) |
| GET | `/auth/me` | Utilisateur connecté | Oui |

- La session est un cookie `session` (`httpOnly`, `SameSite=Lax`, `Secure` en production), valable 30 jours et prolongé automatiquement quand il est utilisé.
- Toutes les autres routes de l'API (sauf `/health`) renvoient **401 `UNAUTHORIZED`** sans session valide.
- Mot de passe : 8 caractères minimum. L'e-mail est enregistré en minuscules.
- Codes d'erreur : `EMAIL_TAKEN` (409) à l'inscription, `INVALID_CREDENTIALS` (401) à la connexion, avec le même message que l'e-mail existe ou non.

## Entreprises

| Méthode | Route | Description |
|---|---|---|
| GET | `/companies` | Liste des entreprises (`?search=` pour filtrer par nom) |
| POST | `/companies` | Créer `{ name, website?, location? }` |
| GET | `/companies/:id` | Détail |
| PATCH | `/companies/:id` | Modifier (champs partiels). `website` et `location` acceptent `null` pour être vidés |
| DELETE | `/companies/:id` | Supprimer, avec ses candidatures et leurs notes |

## Candidatures

| Méthode | Route | Description |
|---|---|---|
| GET | `/applications` | Liste, triée par `status` puis `sortOrder` (`?status=` pour filtrer). Chaque élément contient `company: { id, name }` |
| POST | `/applications` | Créer (voir exemple). La carte est placée en bas de sa colonne |
| GET | `/applications/:id` | Détail, avec l'entreprise et les notes |
| PATCH | `/applications/:id` | Modifier (champs partiels). Si `status` change, la carte va en bas de sa nouvelle colonne |
| DELETE | `/applications/:id` | Supprimer (supprime aussi les notes) |
| PATCH | `/applications/:id/move` | Déplacer dans le kanban `{ status, sortOrder }`. Les cartes de la colonne cible à partir de cette position sont décalées d'un cran |

Les champs facultatifs (`jobUrl`, `salary`, `appliedAt`, `followUpAt`) acceptent `null` pour être vidés avec `PATCH`.

### Exemple : créer une candidature

`POST /api/applications`
```json
{
  "companyId": 3,
  "position": "Développeur Fullstack Junior",
  "jobUrl": "https://exemple.ch/jobs/123",
  "status": "applied",
  "salary": "80–90k CHF",
  "appliedAt": "2026-12-01",
  "followUpAt": "2026-12-15"
}
```

Réponse `201 Created` :
```json
{
  "id": 42,
  "companyId": 3,
  "position": "Développeur Fullstack Junior",
  "jobUrl": "https://exemple.ch/jobs/123",
  "status": "applied",
  "salary": "80–90k CHF",
  "appliedAt": "2026-12-01",
  "followUpAt": "2026-12-15",
  "sortOrder": 0,
  "createdAt": "2026-12-01T09:30:00Z",
  "updatedAt": "2026-12-01T09:30:00Z"
}
```

## Notes

| Méthode | Route | Description |
|---|---|---|
| GET | `/applications/:id/notes` | Notes d'une candidature, plus récentes en premier |
| POST | `/applications/:id/notes` | Ajouter `{ content }` |
| PATCH | `/notes/:id` | Modifier `{ content }` |
| DELETE | `/notes/:id` | Supprimer |
