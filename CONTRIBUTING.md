# Règles du repo

Ces règles valent pour tout le monde, y compris les agents IA. Les règles propres à Angular et à TypeScript sont dans [AGENTS.md](AGENTS.md).

## Branches

| Branche      | Rôle                               | Comment elle change                          |
| ------------ | ---------------------------------- | -------------------------------------------- |
| `main`       | Production, protégée               | Pull request depuis `work`, pour une release |
| `work`       | Développement, protégée            | Pull request depuis une branche par sujet    |
| `type/sujet` | Un seul sujet, durée de vie courte | Commits directs, supprimée après la fusion   |

- Personne ne pousse directement sur `main` ni sur `work`.
- Une nouvelle tâche a sa branche, créée à partir de `work` à jour, et sa pull request vise `work`. Le nom de la branche dit le type et le sujet : `feat/page-raids`, `fix/formulaire-contact`, `docs/readme`, `chore/dependances`. Les branches `claude/…` créées par les agents suivent le même parcours.
- Une pull request traite un seul sujet.
- D'une branche de sujet vers `work` : fusion en « squash », pour garder un commit par sujet.
- De `work` vers `main` : pull request de release, ouverte quand `work` est propre (voir ci-dessous). Commit de fusion, jamais de « squash », sinon les deux branches divergent.
- Correctif urgent en production : branche `hotfix/sujet` depuis `main`, pull request vers `main`, puis `main` est reportée dans `work` par une pull request, avec un commit de fusion.

## Avant d'ouvrir une pull request

```bash
npm run build
npm test -- --watch=false
npx prettier --check <fichiers modifiés>
```

Si `mail-api` change, lancer aussi `npm test` dans ce dossier.

La pull request dit ce qui change et comment le vérifier. Un changement visible est accompagné d'une capture d'écran, sur ordinateur et sur mobile (375 px).

## Avant une release vers `main`

`work` est propre quand :

- le site compile et tous les tests passent, `mail-api` compris ;
- il ne reste ni donnée d'essai, ni page inachevée visible, ni bug bloquant connu ;
- le site a été vérifié à la main, sur ordinateur et sur mobile.

La pull request s'intitule `Release : résumé` et liste ce qui part en production.

## Commits

- En français, sous la forme `Zone : changement`, par exemple `Contact : focus sur le premier champ en erreur`.
- Un commit ne mélange pas du formatage et un changement de comportement.

## Code

- **Langue :** noms, commentaires et textes en français. Les termes d'Angular et du web restent en anglais (`service`, `signal`, `input`). Le code existant en anglais est renommé quand on le modifie, pas avant.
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
