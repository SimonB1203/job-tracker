# Conventions de développement

## Git

### Branches
- `main` : toujours dans un état qui fonctionne.
- Une branche par fonctionnalité ou correction : `feat/kanban-drag-drop`, `fix/login-error`, `docs/api-spec`.
- On fusionne dans `main` via une pull request, même en travaillant seul : ça force à relire son propre code et la CI tourne avant la fusion.

### Messages de commit
Format [Conventional Commits](https://www.conventionalcommits.org/) :

```
<type>(<portée>): <description courte au présent>
```

| Type | Usage |
|---|---|
| `feat` | Nouvelle fonctionnalité |
| `fix` | Correction de bug |
| `docs` | Documentation uniquement |
| `refactor` | Restructuration sans changement de comportement |
| `test` | Ajout ou modification de tests |
| `chore` | Configuration, dépendances, outillage |

Exemples :
```
feat(api): add CRUD routes for applications
fix(web): keep card order after drag and drop
docs: describe data model
```

## Code

- TypeScript en mode `strict`.
- Formatage automatique avec Prettier, analyse avec ESLint (configurés dès le début).
- Nommage : `camelCase` pour les variables et fonctions, `PascalCase` pour les composants React et les types, `snake_case` pour les colonnes SQL.
- Pas de secret dans le code : tout passe par les variables d'environnement, documentées dans `.env.example`.

## Tests

- **Unitaires** (Vitest) : logique métier et validation.
- **Intégration** (Vitest) : routes de l'API contre une vraie base de test.
- **Bout en bout** (Playwright) : parcours principaux (inscription, création de candidature, déplacement dans le kanban).
- Une fonctionnalité n'est terminée que si elle est testée.

## Utilisation des assistants IA

- Les parties de base (premières routes, premiers composants) sont écrites à la main.
- Le code généré par IA est relu et compris avant d'être commité. Si on ne sait pas l'expliquer, on ne le commite pas.

## Définition de « terminé »

- [ ] Le code fonctionne et a été testé manuellement
- [ ] Les tests passent
- [ ] Le lint et le formatage passent
- [ ] La doc est à jour si l'API ou le modèle de données change
