# Piloter Shape avec un agent MCP

[Référence complète et arguments](outils-mcp.md) · [Connexion de Claude Code et Codex](lancement.md#connect-an-agent) · [Modèles et configuration](technique.md#model-configuration)

Connecter le client MCP en HTTP Streamable à `/mcp` sur l’instance qui affiche le projet. Avec le lanceur de bureau, l’adresse par défaut est `http://127.0.0.1:5310/mcp`. Sous un préfixe comme `/shape/`, le point d’entrée est `/shape/mcp`. Les clients accèdent au même projet. Garder l’instance locale sur la boucle locale ou protéger l’accès au serveur partagé.

## Mes projets

`lire_projet` donne `nomProjet`, `espace`, les pages du projet actif et les archives. Le nom peut être vide. Le nombre d’esquisses correspond aux identifiants de page qui commencent par `esquisse_`. Le titre visible d’une page peut changer indépendamment de ce classement. Chaque archive expose son `id`, sa `date`, son `nomProjet`, son nombre de `pages` hors accueil temporaire et son nombre d’`esquisses`. Le champ historique `total` inclut l’accueil temporaire.

- Pour renommer le projet, appeler `valider_plan` avec `nomProjet`, la dernière `revision`, `pages: []` et la liste complète des `liens` à conserver.
- Après accord de la personne, `reinitialiser_projet` avec `action: "nouveau"`, `nomProjet` facultatif, `revision`, `surfaceId` et `confirmer: true` archive le projet courant et ouvre le suivant.
- Pour rouvrir une archive après confirmation, passer `action: "archive"`, son identifiant dans `archive`, la dernière `revision` et `confirmer: true`. Le projet que l’on quitte est archivé à son tour. Relire le projet pour vérifier ses pages et ses liens.

## Disposer les pages sur le [canevas](canevas.md)

Lire `lire_canevas` avec `{"apercus":true}` pour obtenir les positions, les liens, les versions et les aperçus disponibles. Envoyer à `placer_page` la `revision` du canevas, `canevas: true`, le `surfaceId` et les coordonnées `x` et `y`. Relire le canevas pour vérifier la position. Les anciens clients qui omettent `canevas` modifient encore les coordonnées historiques de la carte. La vue actuelle ne les utilise pas. Pour ouvrir une page, appeler `piloter_page` avec son identifiant dans `active`.

Pour [relier les pages](canevas.md#pour-les-agents-mcp), utiliser `lire_parcours`, `lire_projet` et `valider_plan`. Dans la télécommande, **Pages** ouvre le canevas. Activez **Liens** et faites glisser le rond de l’objet sur sa destination. Pour un titre, une image ou un texte, relevez son identifiant dans `lire_surface`. Le [guide du canevas](canevas.md#pour-les-agents-mcp) montre comment créer, déplacer et supprimer un seul lien, par MCP direct ou avec `commander_telecommande` et le chat. [Voir les deux méthodes en vidéo](https://bacoco.github.io/Shape/canevas/#pilotage).

## Choisir comment agir

- **Modifier directement le projet.** Claude Code, Codex ou un autre client MCP peut concevoir les pages lui-même, lire les composants, les déplacer et vérifier le résultat. Cette voie fonctionne sans modèle configuré côté Shape.
- **Utiliser les modèles de Shape.** L’atelier complet expose aussi les actions du chat, de la transcription et des images. Chaque action utilise la connexion configurée pour son rôle. Elle peut envoyer les contenus au fournisseur choisi et consommer son quota. `lire_modeles` peut effectuer des appels d’essai. Le mode `--mcp` laisse le module IA désactivé.
- **Piloter la télécommande.** Appeler `etat_telecommande` puis `commander_telecommande` avec le `surfaceId` d’ouverture de la fenêtre, souvent `maquette`. Envoyer par exemple `saisir` avec la demande dans `valeur`, puis `envoyer`. Relire l’état et le projet pour vérifier le résultat. La télécommande doit être ouverte. Pour agir sur une page, utiliser son identifiant courant, fourni par `lire_projet`.

Les actions des modèles sont publiées sur le même point d’entrée que les commandes du projet. Le client interne du chat conserve sa liste restreinte. Les commandes de réglage, de publication et d’enregistrement ne sont pas ajoutées aux capacités du modèle du chat.

## Créer et vérifier des pages

1. Appeler `lire_guide_design`, `lire_projet` et, si nécessaire, `lister_composants` et `decrire_composant`.
2. Produire un plan avec son propre agent, ou appeler `preparer_plan` dans l’atelier complet. Exemple d’arguments pour un projet dont la page active est `home`.

```json
{"surfaceId":"home","demande":"Crée cinq pages reliées pour réserver un atelier de gravure."}
```

3. Relire le brouillon. Pour le montrer dans la télécommande, envoyer `afficher_plan` avec le plan sérialisé dans `valeur`. Transmettre le plan retenu à `valider_plan`, avec sa révision et tous les liens à conserver. Une révision dépassée impose de relire le projet.
4. Si nécessaire, appeler `mettre_en_forme` sur chaque nouvelle page. Cette opération modifie la page. Contrôler `lire_parcours` pour les destinations et `capturer` pour le rendu. `piloter_page` avec `active` et `mode` ouvre la page en mode `Utiliser` ou `Montrer`.

Pour une retouche par le chat intégré, appeler `conversation` avec `surfaceId` et `demande`. Un envoi ordinaire peut modifier la maquette. Pour une [prévisualisation de bouton](retouche.md), utiliser `lire_selection`, `proposer_retouche` et `lire_retouche`. L’accord sur cette proposition reste dans la télécommande.

## Comparer trois variantes

1. Appeler `proposer_variantes` avec la page et la demande. Le modèle doit accepter les images. Pour joindre des références, passer au plus quatre objets de forme `{"numero":1,"url":"data:image/png;base64,…"}`, dans l’ordre croissant. Chaque image PNG, JPEG ou WebP est limitée à 5 Mio.
2. Relire `lire_variantes` avec `surfaceId` et `lot` jusqu’à ce que chaque entrée de `propositions` ait un identifiant ou une erreur. Les identifiants sont temporaires. `image_variante` renvoie un bloc image MCP et `apercu_variante` la structure.
3. Relancer une lettre avec `relancer_variante` ou composer M avec `combiner_variantes`. Après avoir choisi, envoyer `choisir_variante` avec `surfaceId`, `lot` et l’identifiant `id` de la proposition. Un changement de la page ou de sa charte peut invalider le choix.

## Illustrations, charte et guidage

- `generer_image` crée un fichier. Pour remplacer un visuel existant, appeler `proposer_image` avec `surfaceId`, `id`, `description` et `alternative`. Montrer le bloc image et conserver l’identifiant `proposition` du bloc texte. Envoyer ensuite `decider_image` avec la décision `appliquer` ou `rejeter`. L’aperçu expire après trente minutes.
- `extraire_charte` travaille sans modèle. `extraire_charte_ia` peut aussi analyser les images de référence. Pour les fichiers [OpenDesign](opendesign.md), commencer par `importer_opendesign`. Examiner les aperçus avant `appliquer_charte`.
- En mode `Utiliser`, appeler `guider_page` avec la page active, la `revision` de `lire_projet`, la `version` de `lire_contexte` et la `question`. La réponse indique les options et, si possible, la cible. Elle laisse le clic à l’utilisateur.
- `transcrire_guidage` accepte une question enregistrée. Pour une dictée, choisir entre `terminer_prise` pour récupérer le son et `transcrire_prise` pour fermer la prise avec transcription. Ne pas enchaîner les deux sur la même prise. Le microphone du navigateur nécessite un geste local.

## Enregistrer et livrer

Dans une fenêtre Maquette en mode duo, choisir `Utiliser`. `etat_enregistrement` liste les fenêtres connectées. `commander_enregistrement` prend une `action` et, si plusieurs fenêtres sont ouvertes, une `fenetre`. Lancer `commencer`, parcourir les pages avec la souris, puis envoyer `terminer`. L’action `lire` renvoie vingt étapes à partir de `debut`. En relecture, `legender` utilise l’identifiant `etape` et le nouveau `texte`. Les actions `exporter_html` et `exporter_json` déclenchent un téléchargement dans le navigateur. Les captures d’onglet nécessitent l’accord local. Les parcours démarrés manuellement demeurent dans l’onglet.

Pour livrer la maquette elle-même, récupérer `espace` et `revision` avec `lire_projet`.

- `exporter_autonome` renvoie un lien de ressource MCP. Le client lit son URI avec `resources/read` et enregistre le champ `text` du contenu en HTML. L’atelier conserve au plus trois exports pendant dix minutes. Aucun hébergement requis.
- `etat_export` indique si une destination d’hébergement est configurée. Après accord pour publier, appeler `publier_maquette` avec les mêmes arguments et `confirmer` à `true`. Le serveur utilise uniquement la destination configurée.
- Les [commentaires partagés](commentaires-partages.md) sont accessibles par `importer_commentaires_partages`, `lire_commentaires_partages`, `rattacher_commentaire_partage` et `traiter_commentaire_partage`.

Les opérations Git sur les [dossiers de versions](versions.md) et l’édition de [fichiers d’application locale](application.md) sont des utilitaires séparés. Le serveur MCP du projet ne donne aucun accès général au terminal.
