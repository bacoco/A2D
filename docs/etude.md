# Étude et décisions

Rédigé le 13 décembre 2026. Ce document garde **toutes les idées et décisions** de l'étude qui a donné naissance à Shape (d’abord nommé A2DSFR, puis A2D). Le plan de travail est dans [`plan.md`](plan.md) ; l'état du projet et la consigne de reprise sont dans [`reprise.md`](reprise.md).

**Niveau de preuve.** Sources web lues le 13 décembre 2026 (liens en bas). Démonstration de Nano Banana 3 observée image par image. **Aucun code A2UI n'a été installé ni exécuté.** Les chiffres d'éditeurs cités ne sont pas des mesures.

## 1. Le besoin

Générer des interfaces et des maquettes **en parlant à un chatbot**, pour comprendre le besoin d'un client, puis les **retoucher avec précision** : désigner un élément, le modifier, le déplacer.

Le défaut constaté quand un modèle écrit du HTML : à chaque retouche il récrit la page entière et peut toucher à ce qui n'était pas visé ; les éléments n'ont pas d'identité stable d'une version à l'autre.

## 2. Décisions du propriétaire du dépôt

1. **Ne pas réinventer la roue** : reprendre A2UI en entier, pilotage en direct compris. Le chat qui modifie la page *est* un agent qui pilote une interface.
2. **Shape est un projet à part**, public : l'équivalent d'A2UI appliqué au design du DSFR.
3. **Un serveur MCP encapsule Shape** : c'est par lui qu'une interface est créée et manipulée.
4. **Un chatbot branché sur Albert** (l'API d'IA de l'État) génère les interfaces et les maquettes.
5. **Des images de design** (planche des composants, écrans types) peuvent aider le modèle. Ce n'est pas acquis : à mesurer, et à abandonner si elles n'apportent rien.
6. **La description A2UI est la référence** d'un écran. Le HTML et le PNG ne sont plus qu'un export facultatif (orientation formulée comme une question : à confirmer).
7. **Licence** : la même que le code du DSFR, Licence Ouverte 2.0 (Etalab 2.0).

## 3. Ce qu'A2UI fournit

A2UI (Google, Apache 2.0) : un agent décrit une interface en JSON à partir d'un **catalogue** de composants permis ; l'application l'affiche avec ses propres composants.

| Brique | Ce qu'elle apporte |
| --- | --- |
| Messages `createSurface`, `updateComponents`, `updateDataModel`, `deleteSurface` | Une surface par écran. Une mise à jour remplace la définition complète **d'un** composant, désigné par son `id` : on ne renvoie que ce qui change. |
| Composants à plat, `id` stables, racine `root`, enfants par identifiant | Chaque élément a une identité durable. |
| Message `action` (rendu → agent) : `name`, `surfaceId`, `sourceComponentId`, `context` | Un clic dit à l'agent quel composant est visé. |
| Message `error` : `VALIDATION_FAILED`, `UNALLOWED_PARENT`, `UNALLOWED_CHILD`, avec le chemin du champ fautif | Boucle « écrire, valider, corriger ». |
| Catalogue : un JSON Schema par composant, `instructions` pour le modèle, `allowedParents` / `allowedChildren`, `@checks`, plusieurs catalogues par surface (`@catalogId`) | Le format du catalogue DSFR. Catalogue de base : 18 composants. |
| Modèle de données (`updateDataModel`, liaisons `@path`) | Données d'exemple séparées de la structure. |
| `@a2ui/web_core`, `@a2ui/react` | État des surfaces, validation, moteur de rendu React. |
| `@a2ui/agent` | Enseigne le catalogue au modèle, compile sa réponse en messages validés. |
| A2UI Express | Format court écrit par le modèle, compilé en messages. |
| A2UI sur MCP | Guide officiel : la structure est une ressource MCP, un appel d'outil renvoie les mises à jour. |

**À savoir.** La spécification affiche la v1.0 comme courante (mise à jour le 8 juin 2026) ; le guide des moteurs de rendu classe la v0.9.1 « en production » et la v1.0 « candidate ». Le champ `version` a changé de forme entre brouillons. La documentation des catalogues sur mesure côté web porte encore un « TODO ». Les paquets sont jeunes (`@a2ui/agent` 0.4.0, `@a2ui/react` 0.17.1, `@a2ui/web_core` 0.18.0). Sur A2UI Express, Google annonce « jusqu'à 3× plus rapide » ; une lecture indépendante des essais enregistrés relève une médiane de latence plus haute (9,30 s contre 5,54 s en JSON direct). **Aucun catalogue DSFR pour A2UI n'a été trouvé.**

Écartés : json-render (même idée, lié à React et Zod, format non normalisé) ; un format maison (même travail, sans interopérabilité) ; le protocole seul sans pilotage en direct (première recommandation, rejetée par le propriétaire).

## 4. Idées d'interaction à reprendre

### Ce que montre la démonstration de Nano Banana 3 (écrans simulés, selon Google)

- **L'objet d'abord** : un contour en pointillés, sans poignées, dit « ceci est sélectionné ».
- **Les actions sont posées sur l'objet** : une étiquette « Drag to move » collée au cadre ; un point relié à une étiquette « Change material » avec une vignette de ce qui est proposé ; « Change colour to #BB800C » avec sa pastille. Ce sont des demandes toutes prêtes : un clic, rien à écrire.
- **Le geste devient une intention** : pendant le glissement, seul un cadre fantôme suit le curseur ; au lâcher, l'objet est refait à sa place et le reste ne bouge pas.
- **Deux niveaux de cadre** : pointillés sur une image, cadre à poignées quand l'objet est réellement un calque.
- **Vue en couches** de l'image.
- Dans le produit réel, des testeurs ne trouvent pas le glisser-déposer : c'est une cible, pas un acquis.

### Ce que font les outils d'écran

| Outil | Leçon |
| --- | --- |
| v0 (mode Design) | Texte, espacement, suppression appliqués directement, sans appel au modèle ; poignées, glisser pour réordonner, barre flottante, panneaux Calques et Propriétés. |
| Replit | Modifications simples appliquées directement ; les complexes partent vers l'agent avec un contexte ciblé. |
| Lovable, Onlook | Un repère stable relie chaque élément affiché à sa source. |
| Figma Make | La sélection ne marche qu'avec une structure connue (Tailwind + shadcn/ui) ; les modifications sont mises en attente puis envoyées ensemble. |
| Google Stitch | Sélectionner un composant propose quatre actions ; on dessine sur l'écran et un modèle de vision lit la capture annotée. |
| Agentation, React Grab | L'annotation devient un contexte structuré pour l'agent : sélection multiple, zone, sélecteurs stables. |
| Magic Patterns | Trois modes nommés : utiliser, inspecter, modifier à la main. |
| tldraw Make Real | Boucle : dessiner sur le résultat, relancer. |
| Morph, Relace | Le modèle écrit un extrait minimal, fusionné par un mécanisme dédié. |
| Set-of-Mark (recherche) | Des numéros posés sur une image améliorent la désignation par un modèle de vision, mauvais pour donner des coordonnées. |
| Qwen-Image-Edit, Qwen-Image-Layered | Équivalents à poids ouverts pour la retouche d'image par zones et par calques (illustrations, pas écrans). |

### Les idées retenues pour le chatbot et le serveur MCP

1. **Trois niveaux de modification** : *direct* (texte, propriété, suppression, déplacement : appliqué par le code, sans modèle) ; *local* (le modèle ne reçoit et ne renvoie que le composant visé) ; *écran* (demande qui vaut pour tout l'écran).
2. **Vérifier le périmètre** : après une retouche locale, comparer les listes de composants ; si autre chose a changé, le montrer et proposer « garder » ou « annuler ce changement-là ». Jamais de refus.
3. **Compte rendu par composant**, avec annulation unitaire ; chaque version garde les opérations qui y ont mené.
4. **Barre d'actions sur le composant sélectionné** : Texte, Déplacer, Supprimer, Demander…, puis les variantes permises, **tirées du catalogue sans modèle**, et deux ou trois demandes plausibles proposées par le modèle (rien n'est appliqué avant le clic).
5. **Panneau de propriétés tiré du catalogue** : les valeurs permises deviennent des contrôles.
6. **Glisser pour déplacer** : cadre fantôme, barre d'insertion, opération locale sur la liste d'enfants du parent ; équivalent clavier.
7. **Corriger un texte sur place** (double-clic).
8. **Repères numérotés pour le modèle de vision** : pour « le bouton en haut à droite », envoyer la capture avec un numéro par composant ; le modèle répond par un numéro ; la cible est montrée avant d'agir.
9. **Parler en montrant** : pendant une dictée, les composants pointés sont enregistrés ; « mets ça là » garde sa phrase, les cibles voyagent à part.
10. **Panneau Structure** : l'arbre des composants, pour sélectionner et réordonner.
11. **Trois modes clairs** : Utiliser (les actions fonctionnent), Montrer (sélection et gestes), Annoter (remarques groupées envoyées ensemble).
12. **Trois propositions côte à côte** (disposition, densité, hiérarchie) : trois surfaces ; « la C avec le tableau de la A » = copie d'un sous-arbre.
13. **Demande hors catalogue** : un composant `Libre` (fragment HTML/CSS limité à lui-même et nettoyé). L'écran s'affiche ; le fragment est signalé « hors catalogue ». Le compte des passages par `Libre` désigne les composants à ajouter.
14. **Image vers surface** : une capture d'application existante ou un croquis est transcrit en composants du catalogue ; ce qui n'a pas d'équivalent est signalé.

### Backlog — Sélection et déplacement à la manière de HyperFrames

**Étude à planifier.** Peut-on sélectionner directement n’importe quel élément d’une page Shape, même imbriqué, puis le déplacer à la souris en voyant immédiatement où il sera déposé et comment les éléments voisins se réorganiseront ?

- Examiner le dépôt GitHub de HyperFrames et d’autres éditeurs open source. Repérer dans le code comment ils identifient l’objet sous le pointeur, dessinent le cadre de sélection et prévisualisent le déplacement.
- Comparer le placement libre à l’insertion dans une grille responsive sur trois cas concrets — déposer sous un bloc, entre deux éléments ou sur plusieurs colonnes.
- Évaluer comment traduire le geste en une opération A2UI réversible, également accessible par MCP, sans laisser de commandes d’édition sur la page générée.

**Livrable attendu** — une courte note avec liens vers les fichiers étudiés, licences, idées transposables et limites pour Shape. Toute reprise de code ou réalisation d’un prototype fera l’objet d’une décision séparée.

## 5. Le DSFR

- Une cinquantaine de composants ; version courante 1.15 (`@gouvfr/dsfr` 1.15.4). Composants React : `@codegouvfr/react-dsfr` 1.36.2 (MIT).
- **Périmètre d'usage** : réservé aux sites en `.gouv.fr` et aux applications mobiles de l'État ; chaque site est approuvé par le SIG ; un usage hors cadre qui crée une confusion avec un service public expose à des sanctions pénales (modalités du 20 juillet 2026, article 433-13 du code pénal). Les maquettes n'y sont pas mentionnées. Les fondamentaux (couleurs, typographie) ne se modifient pas.
- **Licence du code** : Etalab 2.0, polices Marianne exclues.
- Un serveur communautaire DSFR-MCP existe (documentation, validation HTML, accessibilité) : utile en contre-expertise du rendu.

## 6. Risques

- **Albert** : rien n'établit que ses modèles écrivent de l'A2UI valide, ni qu'ils acceptent les appels d'outils. C'est le premier essai.
- **Versions d'A2UI en mouvement** : choisir une version et figer les dépendances.
- **Variété appauvrie** : trois propositions trop proches quand le catalogue est fermé.
- **Catalogue trop étroit** : trop de `Libre`.
- **Entretien** : suivre les versions du DSFR.
- **Créer un écran outil par outil est lent** : un outil doit accepter toute la liste de composants.
- **Le serveur MCP n'affiche rien** : il faut un canal vers le moteur de rendu.

## 7. Questions ouvertes

1. Noms des composants : français du DSFR (`Bouton`, `FilAriane`) ou anglais de `react-dsfr` (`Button`, `Breadcrumb`) ? Proposition : français, correspondance dans le catalogue.
2. Version du protocole A2UI : v0.9.1 ou v1.0 ?
3. Les palettes restent-elles réglables sous le DSFR, qui interdit de modifier ses fondamentaux ?
4. Faut-il consulter l'équipe du DSFR (SIG) ?
5. Mention du concédant dans `LICENSE.md` (aujourd'hui « bacoco et les contributeurs de Shape »).
6. Confirmer que le HTML et le PNG ne sont plus qu'un export facultatif.
7. Quel modèle de vision d'Albert ?

## 8. Sources

- **A2UI** : [dépôt](https://github.com/google/A2UI) · [spécification v1.0](https://a2ui.org/specification/v1.0-a2ui/) · [catalogues](https://a2ui.org/concepts/catalogs/) · [guide des moteurs de rendu](https://a2ui.org/guides/renderer-development/) · [guide des agents](https://a2ui.org/guides/agent-development/) · [A2UI sur MCP](https://a2ui.org/guides/a2ui_over_mcp/) · [A2UI et MCP Apps](https://developers.googleblog.com/en/a2ui-and-mcp-apps/) · [A2UI Express](https://developers.googleblog.com/en/fast-reliable-a2ui/) · [lecture indépendante des essais](https://www.nxcode.io/resources/news/a2ui-express-decision-model-ui-latency-2026) · [moteur React de CopilotKit](https://unpkg.com/@copilotkit/a2ui-renderer@1.66.2/skills/a2ui-renderer/SKILL.md) · [note d'AG2 sur le champ `version`](https://docs.ag2.ai/docs/user-guide/a2ui/overview/) · [un serveur MCP A2UI existant](https://glama.ai/mcp/servers/mitsuru/a2ui-mcp)
- **DSFR** : [composants et modalités d'utilisation](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants) · [dépôt](https://github.com/GouvernementFR/dsfr) · [présentation du SIG](https://www.info.gouv.fr/organisation/service-d-information-du-gouvernement-sig/systeme-de-design) · [DSFR-MCP](https://lobehub.com/en/mcp/alexmacapple-dsfr-mcp)
- **Interaction** : [Nano Banana 3](https://deepmind.google/models/nano-banana/nano-banana-3/) · [essai de l'éditeur Gemini](https://techpp.com/2026/12/09/how-to-use-google-nano-banana-3/) · [v0, mode Design](https://v0.app/docs/design-mode) · [v0, juin 2026](https://alphasignal.ai/news/vercel-s-v0-adds-drag-and-drop-design-to-kill-the-figma-handoff) · [Replit](https://docs.replit.com/learn/design/visual-editor) · [Lovable](https://lovable.dev/blog/visual-edits) · [Onlook](https://github.com/onlook-dev/onlook) · [Figma Make](https://help.figma.com/hc/en-us/articles/42009840449175) · [Stitch](https://medium.com/design-bootcamp/my-hands-on-walkthrough-of-google-stitchs-biggest-upgrades-yet-b8cb921ccee8) · [Agentation](https://www.producthunt.com/products/agentation) · [Magic Patterns](https://www.magicpatterns.com/docs/documentation/feature-releases/changelog) · [Morph](https://docs.morphllm.com/models/apply) · [Relace](https://blog.continue.dev/instant-apply-with-relace) · [Set-of-Mark](https://arxiv.org/abs/2310.11441) · [Qwen-Image-Edit](https://qwenlm.github.io/blog/qwen-image-edit/)
- **Écarté** : [json-render](https://github.com/vercel-labs/json-render)
