# Référence MCP de Shape

[Parcours et exemples](mcp.md) · [Connexion](lancement.md#connect-an-agent)

Le serveur de l’atelier annonce **119 outils**. Le mode sans module IA en annonce **96**. Le point d’interrogation marque un argument facultatif. Pour les objets imbriqués, les contraintes et les valeurs par défaut, consulter le schéma JSON de `tools/list`.

Ce fichier est produit depuis deux serveurs locaux par `node essais/atelier/documenter-mcp.mjs`. Ajouter `--verifier` pour contrôler la copie du dépôt.

## Atelier avec module IA, outils supplémentaires · 23

| Outil | Fonction | Arguments |
| --- | --- | --- |
| `apercu_audio` | Transcrire un fragment audio de la prise active sans la terminer. | `surfaceId` (string), `prise` (string), `data` (string) |
| `apercu_variante` | Lire la structure temporaire d’une proposition par son identifiant. | `id` (string) |
| `choisir_destination_image` | Changer le service d’illustration de cette session sur demande explicite. Aucune clé à fournir. | `adresse` (string), `modele` (string) |
| `choisir_modele` | Choisir un modèle proposé par lire_modeles pour le rôle indiqué. | `role` (chat / transcription / image), `modele` (string) |
| `choisir_variante` | Appliquer la proposition choisie à la version comparée. Vérifier le choix avant cet appel. | `surfaceId` (string), `lot` (string), `id` |
| `combiner_variantes` | Créer une proposition M à partir de deux variantes disponibles, éventuellement sur une ligne donnée. | `surfaceId` (string), `lot` (string), `base` (A / B / C / M), `source`, `ligne?` (integer), `demande?` (string) |
| `conversation` | Envoyer un message au chat de l’atelier. Peut modifier le projet. Pour un aperçu de bouton, fournir apercu=true et la sélection. | `surfaceId` (string), `demande` (string), `cible?` (string), `image?` (boolean), `apercu?` (boolean), `contexteApercu?` (object), `references?` (array), `mode?` (texte / outils), `historique?` (array) |
| `decider_image` | Appliquer après accord ou rejeter une proposition d’illustration. Vérifie la version à l’application. | `proposition` (string), `decision` (appliquer / rejeter) |
| `extraire_charte_ia` | Analyser avec le modèle une page, une URL, une version ou jusqu’à quatre images de référence. Aucun changement de thème. | `surfaceId?` (string), `adresse?` (string), `version?` (string), `fichiers?` (array) |
| `generer_image` | Générer une illustration et enregistrer son fichier. Renvoie sa source sans modifier un composant. | `description` (string), `format?` (paysage / portrait / carre) |
| `guider_page` | En mode Utiliser, désigner une commande de la page active sans cliquer. Fournir la version de lire_contexte et la révision de lire_projet. | `surfaceId` (string), `version` (integer), `revision` (integer), `question` (string) |
| `image_variante` | Voir le rendu PNG de la variante désignée par son identifiant. | `id` (string) |
| `interpreter_prise` | Interpréter une prise transcrite et proposer des changements avant application. | `surfaceId` (string), `prise` (string), `consigne?` (string), `discussion?` (array) |
| `lire_destination_image` | Consulter la destination et le modèle d’illustration actifs, sans clé. | — |
| `lire_modeles` | Lister les modèles disponibles par rôle. Peut interroger les fournisseurs configurés. | — |
| `lire_variantes` | Consulter les états et identifiants des propositions d’un lot. | `surfaceId` (string), `lot` (string) |
| `mettre_en_forme` | Recomposer et modifier une page avec le modèle de l’atelier. Lancer après validation du plan. | `surfaceId` (string), `rang?` (integer), `total?` (integer) |
| `preparer_plan` | Rédiger avec le modèle un plan de pages et de liens à partir du brief ou du PRD. Vérifier le résultat avant valider_plan. | `surfaceId` (string), `prd?` (boolean), `demande` (string) |
| `proposer_image` | Produire un aperçu pour un emplacement existant sans modifier la page. Montrer le rendu avant decider_image. | `surfaceId` (string), `id`, `description` (string), `format?` (paysage / portrait / carre), `alternative` (string) |
| `proposer_variantes` | Démarrer trois compositions A, B et C sans modifier la page. Suivre le lot avec lire_variantes. | `surfaceId` (string), `demande?` (string), `references?` (array), `historique?` (array), `base?` (A / B / C / M), `lot?` (string) |
| `relancer_variante` | Régénérer une proposition A, B ou C dans un lot. | `surfaceId` (string), `lot` (string), `lettre` (A / B / C), `demande?` (string) |
| `transcrire_guidage` | Transcrire une question audio en base64 pour guider_page. | `data` (string), `type` (audio/webm / audio/mp4 / audio/ogg) |
| `transcrire_prise` | Terminer la prise puis la transcrire via le service configuré. Remplace terminer_prise pour ce parcours. | `surfaceId` (string), `prise` (string), `debut?` (number), `fin` (number), `pauses?` (array) |

## Outils communs aux deux modes · 96

| Outil | Fonction | Arguments |
| --- | --- | --- |
| `a2ui_action` | Retour du moteur de rendu. | `surfaceId` (string), `name?` (string), `sourceComponentId?`, `timestamp?` (string), `context?` (object), `code?` (string), `message?` (string), `path?` (string) |
| `a2ui_error` | Retour du moteur de rendu. | `surfaceId` (string), `name?` (string), `sourceComponentId?`, `timestamp?` (string), `context?` (object), `code?` (string), `message?` (string), `path?` (string) |
| `abandonner_intervention` | Retirer sa propre annonce sans modifier le projet. | `surfaceId` (string), `intervention` (string), `jeton` (string) |
| `abandonner_prise` | Supprimer une prise. | `surfaceId` (string), `prise` (string) |
| `ajouter_audio` | Ajouter un bloc audio en base64. | `surfaceId` (string), `prise` (string), `index` (integer), `data` (string) |
| `ajouter_gestes` | Ajouter les gestes horodatés de la prise. | `surfaceId` (string), `prise` (string), `evenements` (array) |
| `ajouter_image` | Enregistrer une image PNG, JPEG ou WebP du projet (5 Mo au plus), donnée par son chemin absolu sur cette machine. | `chemin` (string) |
| `annuler` | Revenir à la version précédente, éventuellement pour un seul identifiant. | `surfaceId` (string), `id?`, `version?` (integer) |
| `annuler_intervention` | Annuler avec sa clé la seule retouche publiée, si la cible est restée intacte. | `surfaceId` (string), `intervention` (string), `jeton` (string) |
| `annuler_lot` | Annuler en une décision le dernier lot intact, sans effacer un travail plus récent. | `proposition` (string) |
| `annuler_modifications` | Annuler seulement les opérations indiquées. | `surfaceId` (string), `version` (integer), `proposition` (string), `indices` (array) |
| `appliquer_charte` | Après validation explicite des deux planches, appliquer la charte au projet. | `validation` (string) |
| `appliquer_dictee` | Appliquer en une version la dernière interprétation claire de la prise, après validation du lot. | `surfaceId` (string), `version` (integer), `prise` (string), `tour` |
| `appliquer_gabarit` | Appliquer un gabarit à tout le projet : thème, DESIGN.md, en-tête et pied de page communs. restaurer_theme le retire. | `gabarit` (epure / argile / encre / carnet / escale / nuit / indigo / atelier / azur / piste / papier), `revision?` (integer) |
| `appliquer_image_proposee` | Après accord de l’auteur, remplacer uniquement l’image et son texte alternatif sur la version validée. | `chemin` (string), `espace?` (string), `surfaceId` (string), `id` (string), `version` (integer), `alternative` (string) |
| `appliquer_lot` | Après accord, appliquer exactement la proposition entière si le projet est intact. | `proposition` (string) |
| `appliquer_modifications` | Accepter les indices indiqués, à partir de zéro. | `surfaceId` (string), `version` (integer), `proposition` (string), `indices` (array) |
| `capturer` | Capturer la surface en PNG. | `surfaceId` (string), `reperes?` (boolean) |
| `commander_enregistrement` | Piloter un parcours démarré par MCP dans la maquette ouverte en mode Utiliser. Préciser fenetre si plusieurs. lire renvoie 20 étapes à partir de debut (0 par défaut). legender et retirer ciblent un identifiant etape. Les exports sont téléchargés dans le navigateur. | `fenetre?` (string), `action` (commencer / pause / reprendre / terminer / lire / renommer / legender / retirer / exporter_html / exporter_json / fermer), `etape?` (integer), `texte?` (string), `debut?` (integer) |
| `commander_telecommande` | Piloter la fenêtre par son surfaceId initial. valeur contient le texte pour saisir ou repondre, le JSON sérialisé pour afficher_plan, une URL data base64 pour joindre_image (ajouter jusqu’à 4 références), le numéro pour retirer_piece (sans valeur pour tout retirer), un identifiant pour choisir_micro. Lire etat_telecommande après envoi. Le micro exige un geste local. | `surfaceId` (string), `action` (ouvrir_chat / fermer_chat / maintien / demander_micro / abandonner / couper_micro / Conversation / Édition / Pages / Style / saisir / envoyer / choisir_micro / joindre_image / joindre_planche / retirer_piece / inserer_dictee / inserer_remarques / nouvelle_demande / repondre / afficher_plan / fermer_plan), `valeur?` (string) |
| `commencer_intervention` | Annoncer une retouche de texte local à la version de lire_canevas. Garder la clé jeton privée. Publier ou abandonner dans les dix minutes. | `surfaceId` (string), `id`, `champ` (texte / libelle / titre), `auteur` (string), `version` (integer) |
| `composer` | Combiner des opérations en une version. placer déplace autour du repère, repartir ajuste une colonne sur 12 ou égalise la ligne avec 0. Les identifiants des ajouts sont automatiques. | `surfaceId` (string), `version?` (integer), `operations` (array) |
| `copier_branche` | Copier un sous-arbre en dernière position. Les liaisons de données utilisent le modèle de destination. | `surfaceId` (string), `source`, `id`, `parent`, `version` (integer), `versionSource` |
| `creer_surface` | Créer un écran complet avec root et ses descendants. | `surfaceId` (string), `composants` (array), `donnees?` (object) |
| `decrire_composant` | Lire les propriétés, contraintes et un exemple. | `nom` (string) |
| `demarrer_prise` | Démarrer une prise, date en millisecondes Unix. Pour répondre à une question, passer la prise précédente dans reponseA. | `surfaceId` (string), `reponseA?` (string), `debut` (number), `type` (audio/webm / audio/wav / audio/mp4 / audio/ogg) |
| `deplacer_composant` | Déplacer à un rang final compté depuis zéro. | `surfaceId` (string), `id`, `parent`, `position` (integer) |
| `dupliquer_surface` | Créer une variante indépendante. | `surfaceId` (string), `destination` |
| `editer_charte` | Reprendre les réglages sans renvoyer les sources au modèle. | `version` (string) |
| `enregistrer_contexte` | Enregistrer la sélection ou les annotations après lecture de la révision. | `surfaceId` (string), `version` (integer), `revision` (integer), `remarques?` (object), `selection?` (array), `dessins?` (array) |
| `enregistrer_interpretation` | Enregistrer l’interprétation d’une prise transcrite : une question, ou des opérations que appliquer_dictee publiera. | `surfaceId` (string), `prise` (string), `revisionDesign?` (string), `version` (integer), `consigne?` (string), `question?` (string), `operations?` (array), `modele` (string), `vision?` (boolean) |
| `enregistrer_transcription` | Enregistrer la transcription horodatée d’une prise close, en millisecondes depuis son début. Rend les gestes associés à chaque phrase. | `surfaceId` (string), `prise` (string), `texte` (string), `segments` (array) |
| `etat_enregistrement` | Lister les fenêtres Maquette ouvertes. Pour lire la prise, demander lire à commander_enregistrement. | — |
| `etat_export` | Consulter la destination de publication configurée ou son erreur. | — |
| `etat_telecommande` | Lire la disponibilité, le mode et le statut du micro et de la discussion. | `surfaceId` (string) |
| `exporter_autonome` | Générer le HTML hors ligne de la révision de lire_projet. Lire le lien avec resources/read sous 10 minutes. Aucune publication. | `espace` (string), `revision` (integer) |
| `exporter_theme` | Exporter les variables CSS et les exceptions du projet. | — |
| `extraire_charte` | Mesurer une URL HTTPS publique, une page du projet ou les sources d’une version enregistrée. Aucun changement de thème. | `surfaceId?` (string), `adresse?` (string), `version?` (string) |
| `historique_plan` | Annuler ou rétablir en bloc le dernier plan intact. | `revision` (integer), `sens` (annuler / retablir) |
| `importer_commentaires_partages` | Importer des commentaires du même projet. Aucune modification de page ni appel au modèle. | `format` (shape-commentaires/v1), `projetId` (string), `instantane`, `revisionProjet` (integer), `notes` (array) |
| `importer_opendesign` | Lire les trois fichiers d’une charte OpenDesign, sans modèle ni modification du projet. | `manifest?` (string), `css?` (string), `design` (string) |
| `importer_theme` | Importer les variables globales tweakcn de :root et .dark sur la cible. | `surfaceId?` (string), `id?`, `revision?` (integer), `css` (string) |
| `inspecter_element` | Mesurer un élément à 390 et 1440 px, en clair et sombre. Une proposition de retouche ou de modifications compare aussi le rendu si tout le reste est accepté. Lecture seule. | `surfaceId` (string), `id`, `proposition?` (string) |
| `lire_canevas` | Écrans, positions, liens, versions et interventions. Avec apercus, inclure les surfaces des 24 premiers écrans dans la limite de 1 Mo. | `apercus?` (boolean) |
| `lire_charte` | Consulter la charte active et ses versions. | — |
| `lire_commentaires_partages` | Consulter les retours du lecteur et leurs ancrages actuels. | — |
| `lire_contexte` | Lire la sélection et les annotations. | `surfaceId` (string) |
| `lire_design` | Lire le DESIGN.md du projet, la référence de design à suivre pour toute génération ou retouche. | — |
| `lire_guide_design` | Design guidance for generating or redesigning pages, adapted from Impeccable and Taste. | — |
| `lire_lot` | Retrouver le dernier lot encore annulable. | — |
| `lire_parcours` | Boutons et liens de chaque page, avec leur destination. | — |
| `lire_planche` | Lire un PNG de référence de charte. | `numero` (integer), `version?` (string) |
| `lire_prd` | Lire le document de besoins enregistré avec le dernier plan validé. | — |
| `lire_prise` | Lire la dernière prise et sa transcription. | `surfaceId` (string) |
| `lire_projet` | Pages et interactions du prototype. | — |
| `lire_proposition` | Lire la proposition courante. | `surfaceId` (string) |
| `lire_retouche` | Lire les deux rendus de la retouche en attente. | `proposition` (string) |
| `lire_selection` | Lire le bouton sélectionné, sa cible temporaire, son texte, son rayon mesuré et sa capture PNG. | — |
| `lire_surface` | Lire une surface ou un sous-arbre. | `surfaceId` (string), `id?` |
| `lire_theme` | Lire le thème global et ses exceptions par écran et élément. | — |
| `lister_composants` | Consulter les usages. | — |
| `lister_visuels` | Lister les visuels utilisables par clé dans les nouvelles pages de valider_plan. | — |
| `modifier_composants` | Remplacer des définitions complètes par identifiant. | `surfaceId` (string), `composants` (array), `cible?` |
| `modifier_design` | Remplacer le DESIGN.md du projet : direction, palette, typographie, formes, composants et ton. | `design` (string) |
| `modifier_donnees` | Remplacer le modèle de données. | `surfaceId` (string), `donnees` (object) |
| `modifier_theme` | Modifier les variables du projet, ou préciser surfaceId et éventuellement id pour une exception. | `surfaceId?` (string), `id?`, `revision?` (integer), `light?` (object), `dark?`, `mode?` (officiel / personnalise / libre), `aspect?` (light / dark / system), `palette?` (modern-minimal / violet-bloom / t3-chat / twitter / mocha-mousse / bubblegum / amethyst-haze / notebook / doom-64 / catppuccin / graphite / perpetuity / kodama-grove / cosmic-night / tangerine / quantum-rose / nature / bold-tech / elegant-luxury / amber-minimal / supabase / neo-brutalism / solar-dusk / claymorphism / cyberpunk / pastel-dreams / clean-slate / caffeine / ocean-breeze / retro-arcade / midnight-bloom / candyland / northern-lights / vintage-paper / sunset-horizon / starry-night / claude / vercel / darkmatter / mono / soft-pop / sage-garden / c-light-green / c-zen-inspired-theme / c-astrovista / c-minimal-neutral / c-tiesen / c-qrafthive / c-designbyte / c-vtron / c-sage-green / c-enterprise-mod-2 / c-porfolio-theme / c-autoblog) |
| `piloter_page` | Changer la page ou les outils affichés. | `active?` (string), `retour?` (boolean), `mode?` (Utiliser / Montrer / Annoter), `forme?` (Sélection / Cercle / Rectangle / Lasso / Flèche / Dessin / Objet), `multiple?` (boolean), `deplacement?` (boolean), `numeros?` (boolean), `esquisse?`, `finEsquisse?`, `miseEnForme?` |
| `placer_page` | Déplacer une page sur la carte (coordonnées positives ou nulles) avec la révision de lire_projet ou sur le canevas libre avec canevas=true et la révision de lire_canevas. | `surfaceId` (string), `revision` (integer), `x` (number), `y` (number), `canevas?` (boolean) |
| `previsualiser_charte` | Produire les deux planches HTML et un identifiant de validation sans changer le projet. | `jeton` (string), `profil` (object), `mode` (personnalise / libre) |
| `previsualiser_opendesign` | Voir la page active avant et après les valeurs choisies, en clair et sombre. | `jeton` (string), `choix` (array), `surfaceId` (string) |
| `proposer_lot` | Préparer un remplacement de champ texte ou une exception de couleur principale ou d’arrondi par élément. Afficher exclusions, liens et partages avant accord. Sans publication. | `recherche` (string), `exclure?` (array), `modification` |
| `proposer_modifications` | Préparer des changements sans publier. Omettre prise pour votre propre proposition. Ce champ est réservé à la reprise exacte de l’interprétation enregistrée avec enregistrer_interpretation. | `surfaceId` (string), `version` (integer), `prise?` (string), `operations` (array) |
| `proposer_palettes` | Palettes tweakcn avec variantes claire et sombre : les 42 intégrées, puis les plus aimées de la galerie communautaire. | — |
| `proposer_retouche` | Prévisualiser ensemble le texte et le rayon en pixels du bouton de lire_selection. Rien n’est appliqué. | `cible` (string), `texte?` (string), `rayon?` (integer) |
| `publier_intervention` | Publier le texte annoncé avec sa clé. Si la cible a changé, abandonner et relire le canevas. | `surfaceId` (string), `intervention` (string), `jeton` (string), `texte` (string) |
| `publier_maquette` | Publier un instantané à la destination configurée, uniquement sur demande explicite. Utiliser espace et revision de lire_projet. | `espace` (string), `revision` (integer), `confirmer` (true) |
| `rafraichir_opendesign` | Reprendre les mêmes sources après évolution du thème et garder les choix compatibles. | `jeton` (string), `choix` (array) |
| `rattacher_commentaire_partage` | Rattacher manuellement un retour à un composant actuel, en conservant son origine. | `id` (string), `page` (string), `composant`, `version` (integer) |
| `rechercher_elements` | Filtrer les éléments du projet. id avec surfaceId limite au sous-arbre. style compare une propriété explicite. couleur et rayon mesurent le fond et l’arrondi visibles. variable (ex. primary) cherche une règle déclarée, même héritée. | `filtre` (object) |
| `reinitialiser_projet` | Après confirmation, vider une page ou archiver le projet et ouvrir un projet vierge (nomProjet facultatif), le modèle ou une archive. | `revision` (integer), `action` (vider / nouveau / template / archive), `surfaceId?` (string), `archive?` (string), `nomProjet?` (string), `confirmer` (true) |
| `rejeter_lot` | Écarter une proposition sans publier de changement. | `proposition` (string) |
| `rejeter_modifications` | Rejeter les indices indiqués. | `surfaceId` (string), `version` (integer), `proposition` (string), `indices` (array) |
| `remplacer_arbre` | Remplacer tout l’écran existant par une page complète avec root, en une version. | `surfaceId` (string), `composants` (array), `version?` (integer), `empreinte?` (string), `revisionDesign?` (string) |
| `restaurer_charte` | Restaurer une version ou annuler l’import actif. | `revision` (string), `version?` (string) |
| `restaurer_theme` | Retirer une exception ou restaurer le thème du projet. Par défaut, sans cible, effacer aussi les couleurs locales. complet=false les conserve. | `surfaceId?` (string), `id?`, `revision?` (integer), `complet?` (boolean) |
| `retablir` | Rétablir le dernier changement annulé. | `surfaceId` (string) |
| `retirer_composant` | Retirer un sous-arbre. | `surfaceId` (string), `id` |
| `retoucher` | Fusionner les seules propriétés fournies. | `surfaceId` (string), `id`, `proprietes` (object), `cible?` |
| `signaler_telecommande` | Publier l’état de la télécommande. | `surfaceId` (string), `fenetre` (string), `etat` (object), `id?` (string), `erreur?` (string) |
| `supprimer_page` | Après confirmation, supprimer une page, son historique et les liens qui partent d’elle ou y mènent. Annulable par historique_plan. | `revision` (integer), `surfaceId` (string), `confirmer` (true) |
| `terminer_prise` | Clore la prise et rendre son audio en base64 pour la transcription, à enregistrer ensuite avec enregistrer_transcription. | `surfaceId` (string), `prise` (string), `debut?` (number), `fin` (number), `pauses?` (array) |
| `traiter_commentaire_partage` | Classer ou rouvrir le commentaire indépendamment de son ancrage. | `id` (string), `traite` (boolean) |
| `valider` | Vérifier sans publier. | `surfaceId` (string), `composants` (array), `donnees?` (object) |
| `valider_plan` | Lire lire_guide_design avant une génération ou refonte. Créer des pages complètes (composants avec root, donnees facultatives), simples (description, boutons) ou des copies. Renommer le projet avec nomProjet ou les pages existantes par id et nom. Remplacer la liste complète des liens. Reprendre la révision et les liens à conserver de lire_projet. | `nomProjet?` (string), `revisionDesign?` (string), `brief?` (string), `prd?` (string), `pages` (array), `liens` (array), `revision` (integer) |
| `verifier_modifications` | Vérifier des opérations sur une copie, sans rien publier ni enregistrer. Rend l’erreur exacte du catalogue en cas de refus. | `surfaceId` (string), `version` (integer), `operations` (array) |
| `versions` | Consulter les derniers changements. | `surfaceId` (string) |
