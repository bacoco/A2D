# A2DSFR

Catalogue DSFR et composants React pour [A2UI](https://github.com/google/A2UI) : un agent pilote en direct une interface faite de vrais composants du Système de Design de l'État.

**État au 13 décembre 2026.** Démonstrateur local sur grand écran. Le [plan](docs/plan.md) couvre le catalogue puis l’atelier piloté par MCP. Voir les [preuves et limites](docs/reprise.md).

## Piloter la maquette depuis Claude Code

Ouvrez Claude Code à la racine du dépôt sur votre ordinateur. **Copiez ce message** pour ouvrir une maquette et continuer à la modifier depuis la même discussion. Ce parcours fonctionne sans clé Albert.

```text
Lis le README d’A2DSFR, suis la procédure « Lancement par Claude Code » et ouvre la maquette pour que je la pilote ici via MCP, sans chatbot.
```

### Lancement par Claude Code

```text
Si nécessaire, installe les dépendances avec npm install --ignore-scripts --save-exact
et construis l’application avec npm run build.
Démarre npm run mcp en arrière-plan sur le port 5187 s’il est libre.
Si le port est occupé, réutilise uniquement un serveur A2DSFR vérifié et compatible.
Sinon, choisis un port libre avec A2UI_PORT et adapte les deux adresses ci-dessous.
Ajoute le MCP à ce projet s’il manque, sans remplacer une configuration existante.
claude mcp add --transport http --scope local a2dsfr http://127.0.0.1:5187/mcp
Vérifie avec claude mcp get a2dsfr que le serveur est connecté et que le port
correspond à celui de l’éditeur. En cas de conflit, garde la configuration
existante et utilise un nouveau nom local pour ce serveur. Vérifie son URL
avant de créer ou de modifier une surface.
Avec les outils MCP, ouvre la surface maquette ou, si elle n’existe pas,
crée une page DSFR de suivi de dossier avec un titre, une alerte et un bouton.
Ouvre http://127.0.0.1:5187/?editeur&surface=maquette dans une fenêtre séparée.
Garde le serveur actif et utilise ce MCP pour mes prochaines retouches.
```

Si les outils ne sont pas encore visibles dans la session, vérifiez `/mcp`, puis reprenez la discussion dans ce dossier avec `claude --continue` si nécessaire. L’[ajout local du serveur](https://code.claude.com/docs/en/mcp#local-scope) reste privé à votre compte dans ce projet.

**Pour travailler aussi avec le chatbot**, fournissez `ALBERT_API_KEY` dans l’environnement du serveur et utilisez cette variante du message initial.

```text
Lis le README d’A2DSFR et suis « Lancement par Claude Code » avec npm start à la place de npm run mcp. Ouvre la maquette et la discussion sur la même surface maquette. Garde le MCP connecté pour mes retouches ici.
```

La discussion s’ouvre aussi depuis la maquette avec **Discussion ↗**.

### De l’annotation au résultat

Dans **Annoter**, choisissez **Cercle**, entourez le titre, écrivez votre consigne sous le repère numéroté puis cliquez sur **Commenter**.

![Le titre Suivi du dossier est entouré. Le commentaire demande de le remplacer par Suivi de ma demande.](docs/captures/annotation.png)

Revenez dans Claude Code et collez ce message.

```text
Sur la surface maquette, lis la dernière annotation avec lire_contexte, vérifie la cible avec lire_surface, applique uniquement la demande avec retoucher puis relis la surface pour vérifier le résultat.
```

La page se met à jour en direct. Dans **Montrer**, vous pouvez vérifier le texte et le niveau du titre. Ces deux captures viennent d’un essai avec Claude Code connecté au serveur MCP sans chatbot.

![Après la retouche, le titre Suivi de ma demande est sélectionné et son niveau reste à 1.](docs/captures/edition.png)

<details>
<summary>Voir la télécommande vocale</summary>

La transcription exige `ALBERT_API_KEY` côté serveur. Cliquez sur **Micro ↗**, lancez la prise puis désignez les éléments dans la maquette. **Arrêter et envoyer** lance la transcription avec Albert. **Abandonner** annule la prise. La capture montre un enregistrement avec une entrée audio simulée.

![Télécommande pendant la prise avec bouton rouge Arrêter et envoyer et commande Abandonner.](docs/captures/micro.png)

</details>

## Démarrer en local

Avec Node 22.16 et agent-browser disponible pour les captures, depuis la racine du dépôt, exécuter les commandes suivantes. Le serveur lit ALBERT_API_KEY dans son environnement. Sans clé, les outils et gestes restent utilisables. Ne jamais placer la clé dans le code ou dans une variable destinée au navigateur.

```sh
npm install --ignore-scripts --save-exact
npm test
npm run build
npm start
```

Ouvrir [l’atelier local](http://127.0.0.1:5187/), [la planche](http://127.0.0.1:5187/?vue=planche), [le dossier](http://127.0.0.1:5187/?vue=dossier) ou [les préférences](http://127.0.0.1:5187/?vue=preferences). Les trois dernières pages sont des exemples statiques. Le [rendu direct](http://127.0.0.1:5187/?direct) suit toutes les surfaces. Un client MCP peut utiliser le transport HTTP sans session à l’adresse `http://127.0.0.1:5187/mcp`. Utiliser l’identifiant `ecran` pour ouvrir directement dans l’atelier.

- Demander « Crée un écran avec un titre et un paragraphe », puis « Remplace uniquement le titre ». Le numéro de version indique les modifications appliquées.
- En mode Montrer, sélectionner un composant, modifier ses propriétés ou double-cliquer sur du texte simple. Dans Structure, glisser avant une cible ou utiliser Alt + flèche verticale. En mode Annoter, regrouper les remarques, les relire puis les envoyer.
- Le serveur utilise Albert avec gpt-oss-120b pour le texte. ALBERT_MODEL et ALBERT_BASE_URL (adresse de confiance terminée par /v1) sont réglables au lancement. La case de planche nécessite un modèle qui accepte les images. Pour la simulation isolée sans clé, après construction, lancer `node essais/produit/simulation.mjs`.

## Utiliser les fenêtres indépendantes

- Pour travailler sans chatbot, lancer `npm run mcp` à la place de `npm start`. Le serveur expose les outils et l’éditeur sans charger la conversation. Une clé est nécessaire pour les appels à Albert.
- Depuis [l’écran](http://127.0.0.1:5187/?editeur), utiliser les boutons de fenêtre pour détacher les vues. Avec la conversation activée, ouvrir [la discussion](http://127.0.0.1:5187/?chat). Chaque vue peut s’ouvrir séparément. Autoriser les fenêtres dans le navigateur.
- En mode Montrer, déplacer les éléments avant un autre élément ou utiliser la structure. En mode Annoter, choisir un tracé, dessiner et commenter. Maj + clic ajoute une cible. Pour comparer deux écrans, dupliquer, ouvrir la variante et choisir une branche à copier. Les liaisons utilisent les données de destination.
- Ouvrir [le micro](http://127.0.0.1:5187/?voix) sur le même écran, démarrer, parler et cliquer en mode Montrer ou Annoter. Arrêter et envoyer pour transcrire. Abandonner supprime la prise en cours. Aucun son de réponse. Pour une page existante, vérifier les associations, préciser si nécessaire puis interpréter et accepter les opérations souhaitées. Pour dicter une demande libre, utiliser Insérer la dictée dans la discussion et relire avant envoi. Le bouton Envoyer de la discussion peut modifier directement la page.
- Les commandes npm conservent les écrans, versions et annotations sous `.atelier/<port>`, ignoré par Git. Une instance par dossier. A2UI_DOSSIER permet de choisir le dossier, une valeur vide désactive la sauvegarde. Le son reste en mémoire pendant le traitement. La dernière transcription et les gestes restent accessibles aux clients locaux jusqu’à remplacement, abandon ou arrêt du serveur.

Le processus partage ses surfaces et leur historique entre clients locaux. Il n’authentifie pas les utilisateurs. Ne pas l’exposer sur le réseau. Les demandes et le contenu de la surface sont transmis au modèle lors d’un envoi, avec la planche si elle est cochée. Utiliser uniquement des exemples sans données personnelles.

**Projet non officiel.** Il n'émane ni du Service d'information du Gouvernement ni de l'équipe du DSFR, et n'a pas été validé par eux.

## L'idée

A2UI est un protocole ouvert : un agent décrit une interface en JSON, à partir d'un **catalogue** de composants permis, et l'application l'affiche avec ses propres composants. A2UI prévoit qu'on apporte le catalogue de son système de design. Ce dépôt fournit celui du DSFR.

On ne récrit rien de ce qu'A2UI fournit déjà : protocole, validation, moteur de rendu, SDK d'agent.

## Organisation

1. **Le catalogue DSFR** (`catalogues/dsfr/catalogue.json`), au format A2UI : pour chaque composant, ses propriétés, ses règles de composition, sa description pour le modèle, et la correspondance avec le DSFR (classe, composant `@codegouvfr/react-dsfr`, fiche, version).
2. **Les composants React** qui réalisent ce catalogue avec `@codegouvfr/react-dsfr`, enregistrés auprès du moteur React d'A2UI.
3. **Un serveur MCP** qui encapsule le tout : il tient l'état des surfaces, connaît le catalogue et valide chaque changement. Ses outils : lister et décrire les composants, créer une surface (toute la liste de composants en un appel), modifier des composants par leur identifiant, valider, capturer. Le client du SDK reçoit les erreurs de validation et peut demander une correction. Le serveur n'affiche rien : il pousse les changements au moteur de rendu.
4. **Un chatbot de démonstration**, branché sur [Albert](https://albert.api.etalab.gouv.fr), l'API d'IA de l'État : on décrit l'interface ou la maquette voulue, elle s'affiche en composants DSFR, et chaque message suivant la modifie composant par composant. Albert est le modèle par défaut ; l'adresse et le modèle se règlent (API compatible OpenAI), et la clé reste dans une variable d'environnement, jamais dans le dépôt.
5. **Générés à partir du catalogue** : la planche des composants (un exemple par contrat) et des écrans types (messages A2UI + capture).

**Tout ce qui est propre au DSFR vit dans `catalogues/dsfr/`** : le catalogue et ses composants. Le serveur MCP, le chatbot et le moteur de rendu ne connaissent que le catalogue qu'on leur donne.

**Images de design pour le modèle** : la planche peut être jointe aux consignes d'un modèle de vision. Les écrans types sont des ressources MCP. Leur utilité n'est pas acquise ; la comparaison reste à mener.

## Ce qu'il ne contient pas

La validation A2UI est complétée par les règles de composition du catalogue. Rien qui dépende d'une application particulière. Aucune clé d'accès.

## À qui il sert

À tout assistant d'un service de l'État qui doit afficher, dans une conversation, une interface conforme au DSFR.

## Périmètre d'usage du DSFR

Le DSFR est réservé aux sites en `.gouv.fr` et aux applications mobiles de l'État ; chaque site doit être approuvé par le SIG, et un usage hors cadre qui crée une confusion avec un service public expose à des sanctions pénales (modalités d'utilisation du 20 juillet 2026, [systeme-de-design.gouv.fr](https://www.systeme-de-design.gouv.fr/version-courante/fr/composants)). Ce dépôt est destiné aux projets des services de l'État : s'en servir ne donne aucun droit d'employer le DSFR hors de ce cadre. Le bloc-marque « République française » n'est à employer que si le service y a droit.

## Briques reprises

Versions figées dans package.json et package-lock.json.

| Paquet | Version | Licence | Rôle |
| --- | --- | --- | --- |
| `@a2ui/web_core` | 0.18.0 | Apache-2.0 | État des surfaces, liaisons de données, validation |
| `@a2ui/react` | 0.17.1 | Apache-2.0 | Moteur de rendu React |
| `@a2ui/agent` | 0.4.0 | Apache-2.0 | SDK d'agent : enseigne le catalogue au modèle, compile sa réponse en messages |
| `@codegouvfr/react-dsfr` | 1.36.2 | MIT | Composants React du DSFR |

A2UI 1.0. La version 1.36.2 de react-dsfr embarque le DSFR 1.14.2. Voir les [lectures de licences](essais/etape-0/dsfr/RAPPORT.md).

## Licence

[Licence Ouverte 2.0 (Etalab 2.0)](LICENSE.md) : réutilisation libre, y compris commerciale, à condition de citer la source.

Elle ne porte que sur ce dépôt. Elle ne donne aucun droit sur le DSFR, dont l'usage reste réservé aux services de l'État (voir plus haut), ni sur les polices Marianne et la marque de l'État.

## Documents

- [`docs/etude.md`](docs/etude.md) : les décisions, ce qu'A2UI fournit, toutes les idées d'interaction, les risques, les sources.
- [`docs/plan.md`](docs/plan.md) : le plan global d'implémentation (architecture, serveur MCP, chatbot, étapes).
- [`docs/essai-0a.md`](docs/essai-0a.md) : le protocole de comparaison des modèles.
- [`docs/reprise.md`](docs/reprise.md) : l'état du projet et la consigne pour reprendre le travail.
- [`AGENTS.md`](AGENTS.md) : les consignes pour les agents.
