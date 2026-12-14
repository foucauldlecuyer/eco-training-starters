# Backlog heavy-ops, version 2

Heavy-ops est un outil interne de supervision : connexion, dashboard, table de dossiers, analytics et paramètres. Il sert de projet miroir à Focus-Domino.

Cette version corrige la v1 après lecture du code et mesure du build de production. Les cibles viennent du budget environnemental du dossier.

## Synthèse

| US | Titre | Priorité | KPI | Départ | Cible | Mesuré | Statut |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | Pause du rafraîchissement quand l'onglet est caché | 1 | Requêtes, onglet caché pendant 10 min | 480 | 0 | 0 | Faite |
| 2 | Rafraîchissement toutes les 60 s | 1 | Requêtes en 10 min, onglet actif | 487 | 20 max | 13 | Faite |
| 3 | Pagination des dossiers | 1 | JSON au premier chargement | 157 ko | 31 ko max | 21 ko | Faite |
| 4 | Cache HTTP des paramètres | 2 | Réponses complètes de `/api/settings` après F5 | 1 | 0 | | À faire |
| 5 | Graphiques à la demande | 2 | Éléments du DOM sur le dashboard | 364 | 300 max | | À faire |
| 6 | Rendus limités aux données modifiées | 3 | Rendus de composants dont les données n'ont pas changé | À mesurer | 0 | | Reportée |
| 9 | Durée de conservation des données | 2 | Comptes inactifs depuis plus de 24 mois | Sans limite | 0 | | À faire, sur Focus-Domino |
| 10 | Parcours court jusqu'au domino du jour | 1 | Temps pour consulter le domino du jour | 60 s (hypothèse) | 40 s max | | À faire, sur Focus-Domino |

Les US 7 et 8 de la v1 sont retirées (voir la fin du document). Les numéros ne changent pas, pour garder le lien avec le brief 2.

Les US 1 à 3 partagent un budget : 150 ko au plus pour 10 minutes de dashboard actif, contre 19,1 Mo au départ. Le résultat est de 104 ko. Les mesures du 14/12/2026 sont dans `docs/measures/`.

À chaque PR, la CI refait la mesure et échoue si un chiffre dépasse `budget.json`.

Ordre de réalisation : US 3, puis US 1 et 2. L'US 2 ne rafraîchit que `/api/dashboard`, qui doit donc déjà contenir les compteurs calculés par l'US 3.

## Priorité 1

### US 1 : Pause du rafraîchissement quand l'onglet est caché

En tant qu'opérateur, je veux que le dashboard arrête de se rafraîchir quand je passe sur un autre onglet, afin de ne pas consommer de réseau et de batterie pour un écran que je ne regarde pas.

- **Constat :** `OpsApp.tsx` relance les 4 appels API toutes les 5 secondes, sans tenir compte de la visibilité de l'onglet.
- **Bonne pratique :** suspendre les traitements inutiles quand la page n'est pas visible.
- **KPI :** nombre de requêtes émises quand l'onglet est caché depuis plus de 5 secondes. Cible : 0.
- **Écran :** tous les écrans après connexion.
- **Critères de réussite :**
  - étant donné le dashboard ouvert, quand l'onglet est caché depuis plus de 5 secondes, alors aucune requête n'est émise ;
  - étant donné un onglet caché depuis plus de 60 secondes, quand il redevient visible, alors les données sont rafraîchies une fois, puis le cycle normal reprend.
- **Test :** test automatisé qui simule l'événement `visibilitychange` et compte les requêtes.
- **Lien avec Focus-Domino :** aucun appel au serveur sans action de l'utilisateur.

### US 2 : Rafraîchissement toutes les 60 secondes

En tant qu'opérateur, je veux que les données se mettent à jour toutes les 60 secondes, afin de suivre l'activité sans solliciter le serveur en continu.

- **Constat :** l'intervalle réel est de 5 secondes, et non de 2 secondes comme l'indiquait la v1. Chaque cycle recharge aussi les dossiers, les paramètres et les analytics, même quand l'écran ne les affiche pas.
- **Bonne pratique :** adapter la fréquence de rafraîchissement au besoin métier. La page Réglages prévoit une relecture des alertes toutes les 15 minutes : 60 secondes suffisent.
- **KPI :** nombre de requêtes en 10 minutes, onglet actif. Départ : 487. Cible : 20 au plus.
- **Écran :** dashboard.
- **Critères de réussite :**
  - étant donné le dashboard ouvert, quand 60 secondes passent, alors une seule requête est émise, vers `/api/dashboard` ;
  - étant donné la page Réglages, quand elle s'affiche, alors elle indique l'intervalle réellement appliqué.
- **Test :** test automatisé avec une horloge simulée, qui compte les requêtes.
- **Lien avec Focus-Domino :** même règle que l'US 1.

### US 3 : Pagination des dossiers

En tant que gestionnaire, je veux voir les 20 dossiers les plus récents et charger la suite à la demande, afin de ne pas télécharger toute la file à chaque visite.

- **Constat :** l'API envoie 180 dossiers (145 ko), et la table en affiche 18. Le navigateur utilise les 180 pour calculer les compteurs par statut, les moyennes par équipe et les dossiers urgents. Paginer sans déplacer ces calculs rendrait les chiffres faux.
- **Bonne pratique :** n'envoyer que les données affichées.
- **KPI :** poids du JSON au premier chargement d'un écran. Départ : 157 ko. Cible : 31 ko au plus (- 80 %).
- **Écran :** table, dashboard et analytics.
- **Critères de réussite :**
  - étant donné la table, quand elle s'ouvre, alors elle affiche les 20 dossiers les plus récents ;
  - étant donné la table, quand je clique sur « Afficher plus », alors les 20 suivants s'ajoutent à la liste ;
  - étant donné les 180 dossiers, quand l'API calcule les compteurs, les moyennes et les urgences, alors les résultats sont identiques à ceux d'avant ;
  - étant donné un écran, quand il s'ouvre, alors il ne demande que les données qu'il affiche.
- **Test :** tests d'API sur le nombre de dossiers, le poids de la réponse et les compteurs.
- **Lien avec Focus-Domino :** afficher un seul domino, et n'envoyer que lui.

### US 10 : Parcours court jusqu'au domino du jour

En tant qu'utilisateur de Focus-Domino, je veux voir mon domino du jour dès l'ouverture, afin de savoir quoi faire sans chercher et de passer moins de temps sur l'écran.

- **Constat :** dans l'ACV, le temps d'usage explique 5,1 g des 5,4 g de gain prévus. La consultation est répétée 30 fois par mois. L'écran n'est pas encore développé : cette US fixe donc une règle à respecter dès sa conception.
- **Bonne pratique :** réduire le nombre d'étapes du parcours le plus fréquent.
- **KPI :** temps pour consulter le domino du jour. Départ : 60 secondes, hypothèse de l'ACV. Cible : 40 secondes au plus.
- **Écran :** domino du jour et création d'un but, dans Focus-Domino.
- **Critères de réussite :**
  - étant donné un utilisateur connecté qui suit une chaîne, quand il ouvre l'application, alors son domino du jour s'affiche sans aucun clic ;
  - étant donné 3 personnes qui consultent leur domino, quand on les chronomètre, alors la moyenne est de 40 secondes au plus ;
  - étant donné les mêmes personnes, quand elles créent un but et ses 10 dominos, alors la moyenne est de 8 minutes au plus, contre 10 dans l'ACV.
- **Test :** test de bout en bout sur l'affichage sans clic, et parcours chronométré avec 3 personnes.
- **Limite :** 3 personnes donnent une indication, pas une preuve statistique.

## Priorité 2

### US 4 : Cache HTTP des paramètres

En tant qu'opérateur, je veux que mon navigateur réutilise les paramètres déjà reçus, afin de ne pas les télécharger à chaque rechargement.

- **Constat :** l'endpoint `/api/referentials/statuses` de la v1 n'existe pas : les libellés de statut sont déjà dans le front. En revanche, toutes les réponses de l'API sont en `no-store`, ce qui interdit le cache.
- **Bonne pratique :** mettre en cache les données qui changent rarement.
- **KPI :** nombre de réponses complètes de `/api/settings` après un rechargement. Cible : 0.
- **Écran :** Réglages.
- **Critère de réussite :** étant donné des paramètres inchangés, quand je recharge la page, alors le navigateur utilise sa copie ou reçoit une réponse 304.
- **Test :** test d'API sur l'en-tête `Cache-Control` et sur la réponse 304.
- **Limite :** la réponse ne pèse que 101 octets. Le gain est faible, d'où la priorité 2.

### US 5 : Graphiques à la demande

En tant que manager, je veux voir d'abord la moyenne de chaque flux et ouvrir le graphique si j'en ai besoin, afin de lire l'écran plus vite.

- **Constat :** les 6 graphiques sont dessinés en CSS, sans librairie. Ils représentent 72 barres, sur 364 éléments du DOM.
- **Bonne pratique :** retirer de l'affichage par défaut ce qui n'aide pas à décider.
- **KPI :** nombre d'éléments du DOM sur le dashboard. Cible : 300 au plus.
- **Écran :** dashboard, section « Flux surveillés ».
- **Critères de réussite :**
  - étant donné le dashboard, quand il s'ouvre, alors chaque flux affiche son titre et sa moyenne, sans barres ;
  - étant donné un flux, quand je clique sur « Voir le graphique », alors ses barres s'affichent.
- **Test :** test de composant sur la présence des barres avant et après le clic.

### US 9 : Durée de conservation des données

En tant qu'utilisateur de Focus-Domino, je veux que mes données soient supprimées si je n'utilise plus le service, afin qu'elles ne soient pas conservées sans raison.

- **Constat :** aucune durée n'est fixée pour les comptes inactifs, et le schéma ne garde pas la date de dernière connexion. Il faut l'ajouter. Heavy-ops lit des fichiers JSON fixes et n'a pas de vrais comptes : cette US concerne donc Focus-Domino.
- **Bonne pratique :** fixer une durée de conservation et supprimer les données à son terme.
- **KPI :** nombre de comptes inactifs depuis plus de 24 mois. Cible : 0.
- **Critères de réussite :**
  - étant donné un compte sans connexion depuis plus de 24 mois, quand la purge s'exécute, alors le compte et ses dominos sont supprimés selon les règles RG-26 et RG-27 ;
  - étant donné un compte connecté depuis moins de 24 mois, quand la purge s'exécute, alors rien ne change.
- **Test :** test d'intégration de la purge avec un compte inactif et un compte actif.
- **À valider :** la durée de 24 mois, et la façon de prévenir l'utilisateur avant la suppression.

## Priorité 3

### US 6 : Rendus limités aux données modifiées (reportée)

En tant qu'opérateur, je veux que seuls les blocs dont les données changent soient recalculés, afin que l'écran reste fluide sur un ordinateur ancien.

- **Constat :** chaque cycle remplace toutes les données et relance le rendu de tout l'écran, toutes les 5 secondes.
- **Bonne pratique :** limiter les calculs et les rendus côté navigateur.
- **KPI :** nombre de rendus de composants dont les données n'ont pas changé, relevé avec le React Profiler. Cible : 0.
- **Écran :** dashboard.
- **Critère de réussite :** étant donné un rafraîchissement où seul le journal change, quand les données arrivent, alors le bloc des indicateurs n'est pas recalculé.
- **Raison du report :** l'US 2 divise déjà ces rendus par 12. Il faut mesurer le reste avant d'ajouter du code.

## User stories retirées

| US de la v1 | Raison du retrait |
| --- | --- |
| 7. Chargement différé des scripts tiers | L'application ne charge aucun script tiers. |
| 8. Compression des icônes de statut | L'application ne charge aucune image. Les 3 SVG du dossier `assets/` ne sont utilisés nulle part. |
