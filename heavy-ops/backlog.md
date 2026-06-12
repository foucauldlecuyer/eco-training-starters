# Backlog heavy-ops

## Contexte du projet

Le projet represente un outil interne avec login, dashboard, table volumineuse, analytics et parametres.

## Thématique 1 : Performance réseau & Optimisation du Polling

### US 1 : Mise en pause du rafraîchissement dynamique (API Page Visibility)
* **Contexte :** En tant qu'opérateur de flux, je veux que le journal d'alertes en direct cesse de rafraîchir ses données lorsque mon onglet de navigateur est en arrière-plan ou minimisé, afin d'éliminer les requêtes réseau inutiles et d'économiser l'énergie de mon terminal.
* **Objectif :** Éliminer 100 % des requêtes réseau d'actualisation automatisées lorsque l'application n'est pas activement consultée.
* **1 bonne pratique d’éco-conception ciblée :** Suspendre les requêtes et les traitements asynchrones non visibles ou inutiles pour l'utilisateur.
* **1 KPI associé :** Nombre de requêtes HTTP générées par minute lorsque l'onglet est inactif.
* **Repo ou écran concerné :** Écran principal de supervision / Composant `Journal live (alertes)` sur `heavy-ops`.
* **Critère de réussite :** L'activité réseau de rafraîchissement tombe à 0 au bout de 5 secondes après le changement d'onglet et reprend automatiquement dès que l'utilisateur affiche à nouveau la page.
* **Niveau de priorité :** Haute (Priorité 1)

### US 2 : Allègement de la fréquence du Polling en navigation active
* **Contexte :** En tant que gestionnaire de flux, je veux que les compteurs d'activité ne s'actualisent que toutes les 60 secondes (au lieu de toutes les 2 secondes), afin de réduire la charge continue sur les serveurs et le processeur client.
* **Objectif :** Diviser par 30 la fréquence des appels de mise à jour automatiques sur les données de veille globale.
* **1 bonne pratique d’éco-conception ciblée :** Augmenter le délai de rafraîchissement des données dynamiques (adapter la fraîcheur au strict besoin métier).
* **1 KPI associé :** Nombre total de requêtes de rafraîchissement par heure et par utilisateur en navigation active.
* **Repo ou écran concerné :** Écran d'accueil / Bloc `KPI de l’activité (tickets traités)` sur `heavy-ops`.
* **Critère de réussite :** L'intervalle de temps entre deux appels API de mise à jour des compteurs est configuré par défaut à 60 secondes sans impacter l'arbitrage quotidien des opérateurs.
* **Niveau de priorité :** Haute (Priorité 1)

---

## Thématique 2 : Sobriété des données & Gestion des Datasets

### US 3 : Pagination et chargement à la demande des listes de dossiers
* **Contexte :** En tant que gestionnaire de dossiers, je veux voir uniquement les 20 dossiers les plus récents par défaut avec un système de déclenchement à la demande, afin de ne pas télécharger un dataset massif au chargement initial de l'application.
* **Objectif :** Réduire de 80 % le volume initial de données JSON transférées sur le réseau lors de l'accès à la file active.
* **1 bonne pratique d’éco-conception ciblée :** Limiter le volume de données chargées en paginant les résultats ou en appliquant du lazy-loading.
* **1 KPI associé :** Poids de la payload JSON initiale renvoyée par l'API (en ko).
* **Repo ou écran concerné :** Écran `Récapitulatif des statuts des dossiers` sur `heavy-ops`.
* **Critère de réussite :** Le chargement initial n'affiche que les 20 premières lignes. La suite du tableau ne se charge que si l'opérateur clique explicitement sur le bouton "Afficher plus".
* **Niveau de priorité :** Haute (Priorité 1)

### US 4 : Mise en cache locale des référentiels et configurations fixes
* **Contexte :** En tant qu'opérateur, je veux que la liste des types d'alertes et les libellés de statuts soient stockés localement dans mon navigateur après la première consultation, afin d'éviter de les télécharger à chaque rechargement de page.
* **Objectif :** Supprimer l'exécution de requêtes API redondantes pour les données structurelles statiques.
* **1 bonne pratique d’éco-conception ciblée :** Mettre en œuvre une stratégie de cache efficace côté client (via `sessionStorage` ou l'en-tête HTTP `Cache-Control`).
* **1 KPI associé :** Nombre d'appels API redondants vers les endpoints de configuration par session utilisateur.
* **Repo ou écran concerné :** Système de routage transverse / Tous les écrans sur `heavy-ops`.
* **Critère de réussite :** Lors d'un rafraîchissement manuel de la page (touche F5), aucune requête réseau n'est émise vers l'endpoint `/api/referentials/statuses` car la donnée est extraite du stockage local.
* **Niveau de priorité :** Moyenne (Priorité 2)

---

## Thématique 3 : Optimisation de l'Interface & Consommation CPU

### US 5 : Élimination des graphiques de flux secondaires et lourds
* **Contexte :** En tant que manager d'équipe, je veux que les graphiques complexes de flux secondaires soient retirés de l'affichage permanent et remplacés par des valeurs textuelles claires, afin de libérer de la mémoire vive et de limiter la fatigue cognitive de mes équipes.
* **Objectif :** Supprimer les librairies de rendu lourd (Canvas/SVG dynamiques) non indispensables à la prise de décision.
* **1 bonne pratique d’éco-conception ciblée :** Éliminer les fonctionnalités et widgets non essentiels et privilégier une interface textuelle accessible à une représentation graphique lourde.
* **1 KPI associé :** Taux moyen d'utilisation du processeur (CPU) par l'onglet du navigateur au repos.
* **Repo ou écran concerné :** Section centrale `Les flux (graphiques)` sur `heavy-ops`.
* **Critère de réussite :** Les 3 graphiques de flux secondaires sont supprimés de la vue par défaut, remplacés par des puces d'information épurées. Un bouton optionnel permet d'accéder au graphique uniquement en cas de besoin d'analyse poussée.
* **Niveau de priorité :** Moyenne (Priorité 2)

### US 6 : Optimisation des cycles de rendu (Re-renders) des composants du Dashboard
* **Contexte :** En tant que développeur, je veux mémoïser les composants du tableau de bord (via `React.memo` ou équivalent) afin d'empêcher des rafraîchissements graphiques en cascade de toute l'interface lorsqu'une seule alerte isolée est reçue.
* **Objectif :** Réduire de 70 % le nombre total d'opérations de recalcul et de rendu graphique du DOM.
* **1 bonne pratique d’éco-conception ciblée :** Optimiser le code client JavaScript et maîtriser le cycle de vie du DOM pour réduire la charge machine.
* **1 KPI associé :** Nombre de rafraîchissements (re-renders) de composants frères mesuré via le profiler par minute.
* **Repo ou écran concerné :** Composant parent du tableau de bord sur `heavy-ops`.
* **Critère de réussite :** L'arrivée d'une nouvelle notification dans le composant `Journal live` ne déclenche aucun rafraîchissement ni réévaluation algorithmique dans le composant adjacent `KPI de l'activité`.
* **Niveau de priorité :** Haute (Priorité 2)

---

## Thématique 4 : Allègement des ressources & Scripts Tiers

### US 7 : Chargement asynchrone et différé des scripts tiers d'analyse
* **Contexte :** En tant qu'administrateur système, je veux que le script tiers de feedback utilisateur ne soit chargé qu'après l'affichage complet des données métiers critiques, afin de ne pas bloquer le thread principal et d'accélérer l'accès aux données.
* **Objectif :** Diminuer le temps de blocage de l'interface utilisateur lors du premier accès.
* **1 bonne pratique d’éco-conception ciblée :** Charger les scripts tiers ou non indispensables de manière asynchrone ou différée (attributs `async` ou `defer`).
* **1 KPI associé :** Temps de blocage total (*Total Blocking Time* - TBT) au démarrage de l'application.
* **Repo ou écran concerné :** Gabarit HTML global (`index.html` / Layout de base) sur `heavy-ops`.
* **Critère de réussite :** Les fichiers JavaScript externes d'analyse et de télémétrie se chargent exclusivement après l'événement `window.onload`.
* **Niveau de priorité :** Moyenne (Priorité 3)

### US 8 : Compression globale et nettoyage des icônes de statut (Points chauds)
* **Contexte :** En tant que membre de la Content Team, je veux que toutes les icônes indicatrices de "points chauds" soient fusionnées, nettoyées de leurs métadonnées et converties dans un format vectoriel optimisé, afin de minimiser le poids global de l'interface graphique.
* **Objectif :** Réduire d'au moins 60 % le poids total des ressources graphiques statiques de l'application.
* **1 bonne pratique d’éco-conception ciblée :** Optimiser, dimensionner et compresser les images et icônes, et privilégier des formats modernes ou vectoriels légers (SVG nettoyé, WebP).
* **1 KPI associé :** Poids cumulé des images et des éléments graphiques téléchargés (en ko).
* **Repo ou écran concerné :** Section `Points chauds (statut)` et dossier assets graphiques de `heavy-ops`.
* **Critère de réussite :** Aucune icône individuelle ne dépasse un poids strict de 5 ko, et toutes les métadonnées de création (logiciels de dessin, commentaires XML) sont purgées des fichiers SVG.
* **Niveau de priorité :** Moyenne (Priorité 3)