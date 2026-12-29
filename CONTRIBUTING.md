# Règles du repo

Ces règles valent pour tout le monde, y compris les agents IA. Les règles propres à Angular et à TypeScript sont dans [AGENTS.md](AGENTS.md).

## Branches

| Branche            | Rôle                               | Comment elle change                                                          |
| ------------------ | ---------------------------------- | ---------------------------------------------------------------------------- |
| `main`             | Production, protégée               | Pull request depuis `work` pour une release, ou depuis `hotfix/…` en urgence |
| `work`             | Développement, protégée            | Pull request depuis une branche par sujet, ou depuis `main` après un hotfix  |
| `type/description` | Un seul sujet, durée de vie courte | Commits directs, supprimée après la fusion                                   |

- Personne ne pousse directement sur `main` ni sur `work`.
- Une nouvelle tâche a sa branche, créée à partir de `work` à jour, et sa pull request vise `work`.
- Une pull request traite un seul sujet.
- D'une branche de sujet vers `work` : fusion en « squash », pour garder un commit par sujet.
- De `work` vers `main` : pull request de release, ouverte quand `work` est propre (voir ci-dessous). Commit de fusion, jamais de « squash », sinon les deux branches divergent.
- Correctif urgent en production : branche `hotfix/description` depuis `main`, pull request vers `main`, puis `main` est reportée dans `work` par une autre pull request. Les deux se fusionnent avec un commit de fusion.

### Nom des branches

Le nom suit [Conventional Branch](https://conventionalbranch.org/) : `type/description`.

| Type                  | Usage                                       | Exemple                  |
| --------------------- | ------------------------------------------- | ------------------------ |
| `feature/` ou `feat/` | Nouvelle fonctionnalité                     | `feat/page-raids`        |
| `bugfix/` ou `fix/`   | Correction de bug                           | `fix/formulaire-contact` |
| `hotfix/`             | Correctif urgent en production              | `hotfix/envoi-mail`      |
| `chore/`              | Le reste : documentation, dépendances, etc. | `chore/dependances`      |

- La description est en minuscules sans accent, avec des chiffres si besoin et des tirets entre les mots. Les points sont réservés aux numéros de version, par exemple `chore/angular-v22.3`.
- Choix propres à ce repo : `work` est une branche permanente au même titre que `main`, les agents IA n'utilisent pas de préfixe à leur nom comme `claude/`, et une release part directement de `work`, sans branche `release/`.

## Avant d'ouvrir une pull request

```bash
npm run build
npm test -- --watch=false
npx prettier --check <fichiers modifiés>
```

Si `mail-api` change, lancer aussi `npm test` dans ce dossier.

Le titre de la pull request suit le format des commits (voir [Commits](#commits)). Lors de la fusion en « squash », vérifier que le message du commit reprend ce titre.

La pull request dit ce qui change et comment le vérifier. Un changement visible est accompagné d'une capture d'écran, sur ordinateur et sur mobile (375 px).

## Avant une release vers `main`

`work` est propre quand :

- le site compile et tous les tests passent, `mail-api` compris ;
- il ne reste ni donnée d'essai, ni page inachevée visible, ni bug bloquant connu ;
- le site a été vérifié à la main, sur ordinateur et sur mobile.

La pull request s'intitule `chore(release): résumé` et liste ce qui part en production.

## Commits

Les messages suivent [Conventional Commits](https://www.conventionalcommits.org/fr/v1.0.0/) : `type(portée): description`.

- **Type :** `feat` (fonctionnalité), `fix` (correction de bug), `docs`, `style` (formatage), `refactor`, `perf`, `test`, `build`, `ci` ou `chore`.
- **Portée :** facultative, la zone concernée, par exemple `contact`, `blog` ou `mail-api`.
- **Description :** en français, courte, sans majuscule au début ni point final.
- **Changement incompatible :** `!` avant les deux-points, ou une ligne `BREAKING CHANGE: explication` en fin de message.
- Exemples : `feat(raids): ajoute la page des raids`, `fix(contact): place le focus sur le premier champ en erreur`.
- Un commit ne mélange pas du formatage et un changement de comportement.

## Code

- **Langue :** code et commentaires en anglais. Les textes affichés sur le site, les commits et les pull requests restent en français. Le code existant en français est traduit quand on le modifie, pas avant.
- **Organisation :** une page par dossier dans `src/app/pages/`, le code partagé dans `src/app/shared/`.
- **Membres de composant :** `protected readonly` pour ce que lit le template, `private readonly` pour le reste.
- **Couleurs :** utiliser les variables CSS de `src/styles.scss`, pas de valeur en dur dans un composant.
- **Formulaires :** Signal Forms pour les nouveaux formulaires. Le serveur et le site appliquent les mêmes limites.
- **Code non utilisé :** le supprimer, Git garde l'historique.
- **Données d'essai :** pas de faux sponsors, avis ou articles dans `work` ni dans `main`.

## Tests

Chaque fonctionnalité a au moins un test de son comportement. Vérifier que le composant se crée ne suffit pas. Une correction de bug ajoute le test qui l'aurait détecté.

## Accessibilité

Aucune erreur AXE et niveau WCAG AA sur les pages modifiées : contrastes, navigation au clavier, focus visible.

## Sécurité et vie privée

- Aucun secret dans le repo : les valeurs vont dans `.env`, et `.env.example` liste les variables sans secret.
- Le repo est public. Masquer les plaques d'immatriculation et retirer les données de localisation **avant** le premier commit d'une photo ou d'une vidéo : l'historique garde les anciennes versions.
- Le serveur valide toujours ce qu'il reçoit, même si le formulaire l'a déjà fait.
