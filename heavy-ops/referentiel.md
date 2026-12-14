# Référentiel d'éco-conception du projet

Ce référentiel retient 8 bonnes pratiques pour Focus-Domino et son projet miroir heavy-ops. Chacune a une condition de réussite et un test. Cinq sont appliquées et vérifiées sur heavy-ops, trois restent à appliquer sur Focus-Domino.

## Démarche

1. **Partir des objectifs.** L'ACV désigne le terminal, puis les serveurs, puis le réseau. Le budget fixe 26 g de CO2e par unité fonctionnelle pour Focus-Domino, et 150 ko par session de 10 minutes pour heavy-ops.
2. **Chercher les pratiques qui y répondent** dans trois référentiels reconnus, consultés le 14/12/2026.
3. **Adapter chaque pratique au code**, avec une condition mesurable.
4. **Compléter** quand aucun critère ne couvre le problème.

| Source | Rôle |
| --- | --- |
| [RGESN, version 2024](https://ecoresponsable.numerique.gouv.fr/docs/2024/rgesn-mai2024/referentiel_general_ecoconception_des_services_numeriques_version_2024.pdf) | Référentiel public de 78 critères. Il donne le cadre et le niveau de priorité. |
| [Bonnes pratiques du collectif Green IT](https://github.com/cnumr/best-practices) | Fiches techniques. Elles donnent une note d'impact sur 5 et renvoient aux critères du RGESN. |
| [GR491 de l'Institut du Numérique Responsable](https://gr491.isit-europe.org/) | Recommandations par métier. Il complète sur les données et l'obsolescence. |

## Bonnes pratiques retenues

| N° | Bonne pratique | Sources | Impact | Effort | Priorité | Projet | État |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Ne charger que les données affichées | RGESN 6.5, RWEB_0046 | 5/5 | 2 j avec la n° 2 | 1 | heavy-ops | Conforme |
| 2 | Paginer les listes | RGESN 4.2, RWEB_0013 | 3/5 | 2 j avec la n° 1 | 1 | heavy-ops | Conforme |
| 3 | Espacer les appels à l'API | RGESN 6.1, RWEB_0021 | 5/5 | 1,5 j avec la n° 4 | 1 | heavy-ops | Conforme |
| 4 | Suspendre l'activité d'un onglet caché | Pratique ajoutée | Non noté | 1,5 j avec la n° 3 | 1 | heavy-ops | Conforme |
| 5 | Fixer un budget et le contrôler | RGESN 1.5 et 6.1 | Non noté | 1,5 j | 1 | heavy-ops | Conforme |
| 6 | Raccourcir le parcours principal | RGESN 4.3, RWEB_0005 | 5/5 | 2 j | 1 | Focus-Domino | À faire |
| 7 | Rester utilisable sur un terminal ancien | RGESN 2.2, RWEB_0058 | 5/5 | 2 j | 1 | Focus-Domino | À faire |
| 8 | Limiter la conservation des données | RGESN 7.2, RWEB_0079 | 4/5 | 1,5 j | 2 | Focus-Domino | À faire |

L'impact est la note des fiches Green IT. L'effort vient du budget financier du projet. La priorité croise les deux avec l'ACV : la pratique 8 passe en second, car elle agit peu sur les 26 g.

## Fiches

### 1. Ne charger que les données affichées

- **Critère d'origine :** « Le service numérique évite-t-il de déclencher le chargement de ressources et de contenus inutilisés pour chaque fonctionnalité ? » (RGESN 6.5, recommandé). Le GR491 demande la même chose pour les réponses d'API (Frontend, recommandation 3).
- **Adaptation :** l'API calcule les compteurs, les moyennes et les urgences. Chaque écran ne demande que ses données.
- **Condition de réussite :** 31 ko de JSON au plus au premier chargement d'un écran.
- **Test :** test d'API sur le poids et les compteurs, puis mesure en CI.
- **Résultat :** de 157 à 21 ko sur l'écran le plus lourd.
- **Blocage rencontré :** le navigateur calculait les compteurs avec les 180 dossiers. Il a fallu déplacer ces calculs avant de paginer.

### 2. Paginer les listes

- **Critère d'origine :** « Le service numérique affiche-t-il uniquement des contenus sans défilement infini ? » (RGESN 4.2, prioritaire). Le RGESN cite le bouton « Voir plus » comme solution valable.
- **Adaptation :** 20 dossiers au départ, puis 20 de plus à chaque clic sur « Afficher plus ».
- **Condition de réussite :** aucun chargement de dossiers sans clic, et 50 dossiers au plus par réponse.
- **Test :** tests d'API sur le nombre, l'ordre et les paramètres refusés.
- **Résultat :** 20 dossiers envoyés au lieu de 180.

### 3. Espacer les appels à l'API

- **Critère d'origine :** « Le service numérique s'astreint-il à un poids maximum et une limite de requête par écran ? » (RGESN 6.1, recommandé). Ce critère demande de préciser si la limite couvre aussi le fonctionnement de l'écran : ici, oui.
- **Adaptation :** un rafraîchissement toutes les 60 secondes au lieu de 5, vers un seul endpoint au lieu de 4.
- **Condition de réussite :** 20 requêtes au plus en 10 minutes.
- **Test :** test automatisé avec une horloge simulée, puis mesure en CI.
- **Résultat :** de 487 à 13 requêtes.
- **Écart :** la fiche RWEB_0021 demande aussi un cache sur chaque endpoint. Il n'est pas en place (US 4, en réserve).

### 4. Suspendre l'activité d'un onglet caché

- **Origine :** pratique ajoutée au projet. Je n'ai pas trouvé de critère dédié aux rafraîchissements d'un onglet caché dans le RGESN. Il traite seulement le cas des vidéos, avec l'écoute seule.
- **Adaptation :** le rafraîchissement suit l'événement `visibilitychange` du navigateur.
- **Condition de réussite :** aucune requête quand l'onglet est caché.
- **Test :** six tests automatisés sur le rafraîchissement, puis mesure en CI.
- **Résultat :** de 480 requêtes en 10 minutes à 0.
- **Limite :** l'onglet caché est simulé dans la mesure.

### 5. Fixer un budget et le contrôler

- **Critère d'origine :** « Le service numérique s'est-il fixé des objectifs en matière de réduction ou de limitation de ses propres impacts environnementaux ? » (RGESN 1.5, prioritaire).
- **Adaptation :** les limites sont dans `budget.json`. La CI les compare à la mesure à chaque PR.
- **Condition de réussite :** la CI échoue quand une limite est dépassée.
- **Test :** la version avec l'US 3 seule a été refusée, la version finale acceptée.

### 6. Raccourcir le parcours principal

- **Critère d'origine :** « Le service numérique optimise-t-il le parcours de navigation pour chaque fonctionnalité principale ? » (RGESN 4.3, recommandé).
- **Adaptation :** le domino du jour s'affiche dès l'ouverture.
- **Condition de réussite :** aucun clic, et 40 secondes au plus par consultation.
- **Test :** test de bout en bout, et parcours chronométré avec 3 personnes (US 10).

### 7. Rester utilisable sur un terminal ancien

- **Critère d'origine :** « Le service numérique est-il utilisable sur d'anciens modèles de terminaux ? » (RGESN 2.2, prioritaire). Le GR491 demande de définir la plage de compatibilité (Frontend, recommandation 4).
- **Adaptation :** tester les trois parcours de l'unité fonctionnelle sur un terminal ancien. Pour un service web, le RGESN demande un processeur sorti il y a 10 ans ou plus.
- **Condition de réussite :** les trois parcours vont au bout, avec 300 ko au plus à la première ouverture.
- **Test :** essai manuel sur un terminal ancien, et contrôle du poids en CI.

### 8. Limiter la conservation des données

- **Critère d'origine :** « Le service numérique met-il en place des durées de conservation sur les données et documents en vue de leur suppression ou archivage passé ce délai ? » (RGESN 7.2, recommandé).
- **Adaptation :** supprimer les comptes inactifs depuis plus de 24 mois. Cette durée est à valider.
- **Condition de réussite :** aucun compte inactif au-delà de la durée fixée.
- **Test :** test d'intégration de la purge (US 9).

## Objectifs non couverts

| Sujet | Critère | Écart | Décision |
| --- | --- | --- | --- |
| Hébergement | RGESN 8.6 | Les serveurs sont à Francfort : 363 g de CO2 par kWh, pour un seuil de 100 g | Reporté. Render n'a pas de région en France. |
| Cache des réponses | RGESN 6.2 | Les réponses de l'API ne sont pas mises en cache | En réserve (US 4) : 101 octets en jeu |
| Notifications | RGESN 4.13 | Sans objet | Focus-Domino n'envoie aucune notification |

## Suivre la conformité

**Indicateur :** nombre de pratiques conformes sur le nombre de pratiques retenues. Au 14/12/2026 : 5 sur 8, soit 5 sur 5 pour heavy-ops et 0 sur 3 pour Focus-Domino.

| Quand | Contrôle | Responsable |
| --- | --- | --- |
| À chaque PR sur heavy-ops | Build, 12 tests et budget, par la CI | Développeur |
| À chaque nouvelle user story | Pratique concernée et effet sur le budget, à noter dans la PR | Développeur |
| Tous les 6 mois | Relecture des sources, mise à jour des fiches et des seuils | Développeur et porteur du projet |

Si la CI échoue, la PR est corrigée. Un dépassement n'est accepté que s'il est justifié dans la PR et compensé ailleurs.

Le plan d'action et son calendrier sont dans la [roadmap](roadmap.md), le détail des tâches dans le [backlog](backlog.md).
