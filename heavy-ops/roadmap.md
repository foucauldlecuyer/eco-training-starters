# Roadmap, version 2

Cette roadmap reprend le plan sur 6 mois du brief 2. Elle indique ce qui est fait, ce qui change de priorité et pourquoi. Les optimisations sont réalisées sur heavy-ops, puis leurs règles sont reprises dans Focus-Domino.

Les mois sont théoriques : ils donnent l'ordre des étapes. Le détail des user stories est dans le [backlog](backlog.md).

## Vue d'ensemble

| Mois | Jalon | Projet | Preuve attendue | Statut |
| --- | --- | --- | --- | --- |
| 1 | Cadrer et mesurer | Les deux | Tag `v0.2-cadrage` | En partie atteint |
| 2 | Réduire les données et les appels (US 1, 2 et 3) | heavy-ops | [PR 1](https://github.com/foucauldlecuyer/eco-training-starters/pull/1) et [PR 2](https://github.com/foucauldlecuyer/eco-training-starters/pull/2) | Atteint |
| 2 | Contrôler le budget à chaque PR | heavy-ops | [PR 3](https://github.com/foucauldlecuyer/eco-training-starters/pull/3) | Atteint |
| 3 | Raccourcir le parcours (US 10) | Focus-Domino | Parcours chronométré | À faire |
| 3 et 4 | Rester utilisable sur les terminaux anciens | Focus-Domino | Résultats des tests | À faire |
| 5 | Limiter la conservation des données (US 9) | Focus-Domino | Test de la purge | À faire |
| 6 | Mesurer l'écart et décider de la suite | Les deux | ACV recalculée | À faire |

## Jalons atteints

### Mois 1 : Cadrer et mesurer

- **Fait :** ACV simplifiée, budget environnemental, backlog v2 et mesure de départ sur le build de production.
- **Reste à faire :** le référentiel de bonnes pratiques et la sensibilisation des parties prenantes.

### Mois 2 : Réduire les données et les appels

Mesures du dashboard ouvert pendant 10 minutes, le 14/12/2026 :

| Indicateur | Départ | Budget | Résultat |
| --- | --- | --- | --- |
| Données, onglet actif | 19,1 Mo | 150 ko | 104 ko |
| Requêtes, onglet actif | 487 | 20 | 13 |
| Requêtes, onglet caché | 480 | 0 | 0 |

La CI refait cette mesure à chaque PR qui touche heavy-ops. Elle échoue si un budget est dépassé.

## Changements de priorité

| Élément | Brief 2 | Version 2 | Raison |
| --- | --- | --- | --- |
| US 3, pagination | Mois 2, avec les US 1 et 2 | Mois 2, en premier | L'US 2 a besoin des compteurs calculés par l'API. |
| CI avec mesure | Absente | Mois 2 | Sans contrôle, les gains peuvent disparaître à la prochaine fonctionnalité. |
| US 4, cache des paramètres | Mois 2 | En réserve | La réponse ne pèse que 101 octets. |
| US 5, graphiques à la demande | Mois 2 | En réserve | Les graphiques n'utilisent aucune librairie, et le budget est déjà respecté. |
| US 6, rendus du dashboard | Mois 3 et 4 | Reportée | L'US 2 divise déjà les rendus par 12. |
| US 7 et 8, scripts tiers et icônes | Mois 3 et 4 | Retirées | L'application ne charge ni script tiers ni image. |
| Limite d'un rappel par jour | Mois 2 | Remplacée par une règle | Focus-Domino n'envoie aucun rappel. La règle devient : aucun appel au serveur sans action de l'utilisateur. |
| US 9, conservation des données | Mois 5, à rédiger | Mois 5, rédigée | Elle concerne Focus-Domino, car heavy-ops n'a pas de vrais comptes. |
| US 10, parcours court | Absente | Mois 3 | Elle apporte presque tout le gain prévu : 5,1 g sur 5,4. Sans elle, la cible de 26 g n'est pas atteignable. |

L'US 10 ajoute 2 jours au budget, qui passe de 14 à 16 jours. Les US en réserve n'y sont pas comptées. Elles seront reprises si une mesure montre qu'elles sont utiles.

## Prochaines étapes

### Mois 3 : Parcours court

- Afficher le domino du jour dès l'ouverture, sans aucun clic.
- Chronométrer 3 personnes sur la consultation et sur la création d'un but.
- **Jalon atteint si** la consultation prend 40 secondes au plus, et la création 8 minutes au plus.

### Mois 3 et 4 : Terminaux anciens

- Tester les trois parcours de l'unité fonctionnelle sur un téléphone ancien : s'inscrire, créer un but, consulter le domino du jour.
- Vérifier le poids de Focus-Domino : 300 ko au plus à la première ouverture, 100 ko ensuite.
- **Jalon atteint si** les trois parcours vont au bout sans blocage.

### Mois 5 : Conservation des données

- Valider la durée de 24 mois et la façon de prévenir l'utilisateur.
- Enregistrer la date de dernière connexion, puis supprimer les comptes inactifs.
- **Jalon atteint si** le test de la purge supprime le compte inactif et garde le compte actif.

### Mois 6 : Bilan

- Refaire les mesures avec le même protocole qu'au mois 1.
- Recalculer l'ACV de Focus-Domino. Cible : 26 g de CO2e au plus par unité fonctionnelle, contre 31 g.
- Garder, corriger ou retirer chaque pratique selon son résultat.

## Risques

| Risque | Réponse |
| --- | --- |
| Les gains de heavy-ops ne se transposent pas en grammes de CO2e sur Focus-Domino | Les présenter séparément. Heavy-ops valide les pratiques, l'ACV mesure Focus-Domino. |
| Une nouvelle fonctionnalité dépasse le budget | La CI échoue. Le dépassement est justifié dans la PR et compensé ailleurs. |
| Aucun téléphone ancien disponible | Simuler un processeur et un réseau lents dans le navigateur, et l'écrire comme limite. |
