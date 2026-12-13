# Reprise du projet

État au 13 décembre 2026, fin de la deuxième session. À mettre à jour à chaque passage de relais.

## Où on en est

- **Une seule branche : `main`.** Tout y est fusionné et poussé.
- **L'étape 0 est faite pour quatre chantiers** (rendu, agent et MCP, DSFR, Albert) : rapports, scripts, tests et sorties brutes dans `essais/etape-0/`. La synthèse est dans [`verifications.md`](verifications.md).
- **L'essai de jonction n'est pas fini** (`essais/etape-0/jonction/`, non commité) : il met de vrais composants `react-dsfr` dans le moteur `@a2ui/react`. Des mesures et des captures existent dans son dossier `sorties/` ; il n'a pas de `RAPPORT.md`. La section 4 de `verifications.md` attend son résultat.
- **Le plan n'est pas encore corrigé** : [`plan.md`](plan.md) est toujours le premier plan, non vérifié.
- **Aucun code du produit n'est écrit.**
- **L'essai réel sur Albert n'a pas tourné** : pas d'accès. La sonde est prête (`essais/etape-0/albert/`).

## Décisions du propriétaire prises pendant cette session

1. Une seule branche, `main` : on y pousse directement ce qui a été exécuté et relu.
2. Le plan est accepté d'avance : tout coder sans attendre sa validation. Le plan corrigé reste à écrire, parce qu'il guide le code.
3. Le projet ne parle que du DSFR : rien sur un autre design, rien sur d'autres projets du propriétaire.

## Ce qui attend le propriétaire

1. Fournir un accès à Albert (clé dans la variable d'environnement `ALBERT_API_KEY`, hors dépôt).
2. Trancher les questions ouvertes de [`etude.md`](etude.md), section 7.

## Prochaines actions, dans l'ordre

1. Finir l'essai de jonction et écrire son `RAPPORT.md` ; compléter la section 4 de `verifications.md`.
2. Récrire `plan.md` en plan vérifié, à partir de `verifications.md` (sections 7 à 9 surtout). Le faire relire par un agent neuf.
3. Coder, étape par étape, chacune avec une démonstration exécutée et une relecture : socle du dépôt et cœur ; catalogue DSFR (lot 1) et rendu ; serveur MCP ; chatbot ; gestes directs ; catalogue complet.

## Consigne de reprise pour un nouvel agent

À coller telle quelle dans une nouvelle session, sur la machine où se trouve le clone :

```text
Tu reprends le projet A2DSFR. Le dépôt est déjà cloné dans ~/develop/A2DSFR (GitHub : bacoco/A2DSFR, droit de pousser par SSH). Travaille dans ce dossier.

1. Lis, dans cet ordre : AGENTS.md, docs/reprise.md, docs/verifications.md, docs/plan.md, docs/etude.md, puis les RAPPORT.md de essais/etape-0/ (rendu, agent-mcp, dsfr, albert). Suis AGENTS.md.

2. Règles du propriétaire, à respecter partout (code, documents, commits) :
   - Une seule branche, main. Pousse directement sur main, mais seulement ce que tu as exécuté et relu. Ne change aucun réglage du dépôt.
   - Le projet ne parle que du DSFR : n'écris rien sur un autre design ni sur d'autres projets du propriétaire.
   - Dépôt public : aucun secret, aucun chemin personnel (remplace-le par <dépôt>) dans les fichiers commités.
   - Écris en français, simplement. Pas de ligne « Co-Authored-By » dans les commits.
   - Installe avec npm install --ignore-scripts --save-exact, versions figées (voir docs/verifications.md, section 9).
   - Tests dans un navigateur : uniquement la commande agent-browser.
   - Dis toujours le niveau de preuve : lu, test, observé, simulé. Un essai contre un faux serveur n'est pas un résultat d'Albert.

3. Le plan est accepté d'avance par le propriétaire : n'attends pas sa validation pour coder.

4. Commence par finir l'essai de jonction dans essais/etape-0/jonction/ (non commité, sans rapport). Vérifie d'abord si un serveur écoute encore sur le port 5185 ; si c'est le serveur Vite de ce dossier, arrête-le par son PID. Questions à trancher par l'exécution : de vrais composants @codegouvfr/react-dsfr s'affichent-ils correctement dans @a2ui/react, qui enveloppe chaque composant dans un élément hôte (grille, groupes de boutons, onglets) ? Quelle parade pour chaque écart ? Quel adaptateur entre les contrats du catalogue et les propriétés de react-dsfr ? Le catalogue écrit une fois (contrats Zod, toJson) valide-t-il les mêmes messages dans Node avec @a2ui/agent ? Un composant « Libre » (fragment HTML nettoyé par DOMPurify) fonctionne-t-il ? Écris RAPPORT.md, complète la section 4 de docs/verifications.md, commite et pousse.

5. Récris docs/plan.md en plan vérifié : architecture, organisation du dépôt, contrat du catalogue DSFR, outils du serveur MCP, chatbot (avec une partie serveur : Albert refuse les appels d'un navigateur), place des images de design, étapes et critères d'acceptation. Fais-le relire par un agent neuf et corrige.

6. Code ensuite tout, étape par étape : socle et cœur ; catalogue DSFR lot 1 et rendu ; serveur MCP ; chatbot ; gestes directs ; catalogue complet. Chaque étape finit par une démonstration réellement exécutée, une relecture par un agent neuf, un commit poussé sur main.

7. Albert : aucune clé n'est disponible. Ne cherche pas de clé sur le disque. Code et essaie le chatbot contre un faux serveur compatible OpenAI, en le disant clairement, et demande au propriétaire comment accéder à Albert pour l'essai réel (variable ALBERT_API_KEY ; commande prête dans essais/etape-0/albert/LISEZMOI.md).

8. À la fin de chaque session, mets à jour docs/reprise.md.
```
