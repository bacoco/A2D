# Reprise du projet A2DSFR

État du 13 décembre 2026. Travail sur main, une seule branche. Aucun déploiement. Lire [AGENTS.md](../AGENTS.md), les [vérifications](verifications.md), le [plan](plan.md) et les limites ci-dessous avant de poursuivre.

## État et preuves

Chaque étape a été relue par un agent neuf. Les essais produit sont dans [essais/produit](../essais/produit/). Les sorties de l’étape 0 restent historiques.

| Étape | Preuve et portée |
| --- | --- |
| Jonction | 251a31f. 34 tests, contrôle des types et mesures sur 50 éléments dans Chromium. Voir [rapport](../essais/etape-0/jonction/RAPPORT.md). |
| Plan | b8d138e. Relu et corrigé sur la portée locale, le CSS et les outils réservés. |
| Cœur | 8bf297b. Tests de mutation, refus, affichage de l’historique, annulations successives et versions sans effet. |
| Lot 1 | 2e4a774. Observé dans Chromium à 1440 × 900. Planche, deux écrans types, onglet, pagination, action avec saisie et titre voisin intact devant un style injecté. |
| MCP | fec4b62. Client du SDK, HTTP sans session, outils, lecture des ressources, capture, diffusion SSE. Reconnexion après coupure et modification pendant la coupure sans recharger la page. Négociation de l’extension vérifiée en mémoire. Aucun hôte tiers testé. |
| Chatbot | 39ee016. Simulation isolée sur les ports 5188 et 5190. Essai réel distinct avec Albert, voir [vérifications, section 10](verifications.md#10-complément-du-13-décembre-après-létape-0). |
| Gestes | 865ce9e. Observé en navigateur et relu dans MCP. Édition sur place, choix d’une variante, déplacement par glissement et par clavier dans Structure, suppression, retour, regroupement des notes, deux écarts annulés séparément et sélection du bon écran. |
| Lots 2 à 4 | 60 contrats au total, dont quatre bêtas et un emplacement réservé. Sept tests Node sur le produit. [Sortie du navigateur](../essais/produit/catalogue.txt) pour les 36 ajouts, dont deux déclencheurs d’une même modale d’affichage. [Nouvel essai réel du chatbot](../essais/produit/albert-catalogue.txt) avec le catalogue élargi, création et retouche réussies sur gpt-oss-120b. |

## Rejouer

Depuis la racine, suivre [le démarrage local](../README.md). Utiliser exclusivement agent-browser pour le navigateur. Les scripts écrivent les captures dans essais/produit. Chaque scénario de création suppose une surface libre. Ne pas arrêter une instance utilisée par quelqu’un d’autre.

- npm test, puis npm run build pour régénérer le catalogue à partir des contrats et contrôler les types.
- Avec npm run preview sur 5186, lancer sh essais/produit/lot1.sh et sh essais/produit/catalogue.sh. Le test des dialogues utilise une session dédiée car une page masquée peut suspendre les transitions CSS.
- Avec npm start sur 5187, lancer node essais/produit/gestes.mjs sur une instance vide puis node essais/produit/mcp.mjs. Les scripts reconnexion.mjs, affichage.mjs et simulation.mjs montent leurs propres serveurs.
- Uniquement pour un essai réel autorisé, fournir ALBERT_API_KEY au serveur, hors dépôt. Avec une instance vide sur 5187, sh essais/produit/albert.sh envoie deux demandes au modèle. Les sorties privées de la sonde de capacité sont ignorées par Git. Ne pas les publier.

## Limites à conserver dans le prochain bilan

- Serveur local sans authentification ni persistance. Historique de 50 versions par écran. Listes d’enfants statiques. Entrées limitées à 256 Kio, 512 entrées par collection et 32 niveaux. npm a signalé cinq alertes élevées dans l’arbre de dépendances figé. Les limites ne constituent pas une preuve de correction de ces alertes.
- L’essai réel établit un parcours simple, sans taux de réussite généralisable. Les mesures de la campagne 0a, l’effet comparé de la planche, la diversité de trois propositions et les performances sur grandes surfaces restent à étudier. Le mode JSON direct est essayé en simulation. Les actions du rendu sont reçues et signalées sans déclencher seules un appel au modèle.
- Les repères des conteneurs peuvent se superposer. La structure permet de sélectionner aussi les enfants rendus par un tableau de propriétés. Le panneau édite les valeurs simples et les variantes. Une sélection locale limite le chatbot à la retouche de cet identifiant. Les gestes directs n’appellent pas le modèle.
- Voir la [portée du catalogue](../catalogues/dsfr/README.md). Les bêtas sont des compositions de maquette. Le bloc-marque est désactivé. L’accessibilité complète, toutes les variantes et les services métier ne sont pas validés. Les idées de l’étude qui dépassent les six étapes ne sont pas des décisions de diffusion.
