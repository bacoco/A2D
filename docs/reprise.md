# Shape — Agent to Design

> [Décisions par projet de référence (OpenPaper, Doop, Mimik, OpenDesign, Freefall, images)](conclusions-projets.md) — fonctionnalités réellement intégrées, limites et suite à réaliser au 18 décembre 2026.

État du 16 décembre 2026. Travail sur main, une seule branche. Développement sur le serveur. Lire [AGENTS.md](../AGENTS.md), les [vérifications](verifications.md), le [plan](plan.md) et les limites ci-dessous avant de poursuivre.

## Enregistrement de parcours · 18 décembre 2026

La maquette en mode Utiliser enregistre les actions, leurs identifiants et les destinations constatées. Relire le guide puis télécharger le HTML et le JSON. Les captures d’onglet sont facultatives selon les capacités du navigateur. [Fonction native et preuves](parcours-natif.md).

## Commentaires sur une maquette partagée · 18 décembre 2026

Le lecteur permet de désigner un élément et de télécharger ses remarques. Dans Pages, importer les fichiers, retrouver les composants, rattacher les commentaires incertains et préparer une retouche. [Guide et preuves](commentaires-partages.md).

## Exporter une maquette interactive

La télécommande peut publier une version figée depuis **Pages**. Un serveur de fichiers sert le lecteur et ses ressources après l’arrêt de Shape. [Configurer la destination et rejouer la recette](export-interactif.md).

## Illustrations et HTML autonome · 18 décembre 2026

Sélectionner un emplacement d’image dans Édition, générer un aperçu puis accepter ou rejeter. Choisir la destination et le modèle en Réglages ou par `.env`. Dans Pages, télécharger le HTML autonome, qui réunit toutes les ressources pour un lecteur hors ligne. [Guide et recette](images-autonome.md).

## Guide de parcours · 18 décembre 2026

Dans Utiliser, ouvrir Guide, poser une question et demander un repère. La personne suit elle-même la commande indiquée. La question peut être dictée via le service audio configuré. [Fonction et recette](guidage.md).

## Configuration et dictée · 18 décembre 2026

Le même clone utilise les modèles disponibles dans chaque installation grâce à [`.env.example`](../.env.example). La voix vérifie le format de transcription de la connexion. [Recette avec Albert via IAGEN et essai de déploiement](dictee-modeles.md).

## Retouche de bouton · 16 décembre 2026

[Essai, captures et commandes](retouche.md). Sélectionner un bouton simple puis demander un aperçu du libellé et de l’arrondi. La télécommande propose le rejet, l’application et l’annulation ciblée. La façade Paper reste réservée au banc de comparaison.

## Import de chartes OpenDesign · 18 décembre 2026

Dans Style, Importer un design puis OpenDesign. Sélectionnez les fichiers et les variables à appliquer. Comparez la page active en clair et sombre, validez ou annulez. [Guide et recette Paper](opendesign.md).

## Importer et vérifier une charte visuelle · 16 décembre 2026

Dans **Style → Importer un design**, ou dans le chat avec « Importe le design de cette maquette », choisir une adresse HTTPS publique, une à quatre images, un PDF ou la page ouverte. Vérifier les mesures locales et les estimations du modèle. Régler la palette, la typographie, les invariants et l’exemple de page. La personnalisation du catalogue conserve sa typographie et ses formes. Le mode libre permet de les régler. Le thème officiel reste accessible dans Style.

Le serveur rend deux planches HTML en PNG. La télécommande montre les deux PNG qui accompagneront les demandes au modèle. **Appliquer à tout le projet** modifie le thème clair et la référence de design du projet partagé en conservant les exceptions locales. **Modifier cette charte** reprend les réglages sans nouvel appel au modèle. **Annuler l’import** retrouve le thème antérieur. L’historique permet de restaurer une version ou de réanalyser ses sources.

Le MCP propose `extraire_charte` pour mesurer une page, un site ou une version, `lire_charte`, `editer_charte`, `previsualiser_charte`, `appliquer_charte`, `lire_planche` et `restaurer_charte`. Les fichiers et l’analyse visuelle passent par `extraire_charte` sur la route LLM. Les aperçus non validés expirent après trente minutes ou un redémarrage. Les images validées vivent dans `images/chartes` du dossier de données. Le fichier du projet conserve leurs empreintes, les mesures et la référence textuelle. Une URL est conservée sous forme de capture.

Avec vision, les variantes et la mise en forme reçoivent le guide entier, le brief disponible et les deux planches du projet ou du catalogue. Le navigateur vérifie la proposition avant publication. Le modèle évalue le rendu dans une conversation distincte. La note donne 30 points au brief, 25 à la charte, 20 à la composition, 15 à la lisibilité et 10 à la cohérence. Sans brief identifiable elle porte sur 70. Les illustrations facultatives sont exclues. Une note absente est signalée. Cet avis ne certifie ni l’accessibilité ni le fonctionnement des interactions.

La comparaison et la mise en forme permettent deux corrections au plus. Parmi les rendus valides, une variante différenciée passe avant un doublon, puis la meilleure note départage les propositions. La comparaison conserve la page jusqu’au choix. Le chat visuel essaie les actions sur une copie, compare les défauts du navigateur et vérifie que les versions sont encore actuelles avant publication. Une retouche ciblée reçoit un avis sans déclencher de refonte automatique.

## Mise en forme et vérification du rendu · 16 décembre 2026

Le guide français complet d’Impeccable et de Taste accompagne chaque tentative. Les contrats du catalogue sont factorisés pour le modèle, avec les propriétés et contraintes des 60 composants. Le MCP valide toujours avec les schémas complets. Le brouillon conserve le titre sans ajouter de surtitre ni imposer la composition guide. Les anciennes pages ne sont pas réécrites au démarrage.

Pour `mettre_en_forme`, le serveur ouvre la proposition temporaire dans le navigateur à 1 440 × 900 et capture toute la page. Il contrôle le contenu principal, les niveaux de titre, les images visibles et le débordement horizontal du document. Si un contrôle échoue, il renvoie les défauts et, avec la vision, la capture au modèle. Trois tentatives au maximum. La capture ne garantit ni le contraste, ni le bon fonctionnement des liens, ni la qualité esthétique. Une erreur de capture ou une modification concurrente empêche le remplacement. L’outil `remplacer_arbre` dispose de tests de refus, d’annulation et de rétablissement dans `essais/produit/refonte.test.mjs`.

En mode duo, un verrou partagé signale la présence de l’aperçu quand le navigateur suspend les minuteries. Sur les navigateurs dépourvus de Web Locks, seule la détection par messages périodiques reste disponible.

## Comparer trois variantes d’une page · 16 décembre 2026

Dans la télécommande, ouvrir une page avec du contenu et cliquer sur **Proposer 3 variantes**, ou dire « Propose trois versions de cette page ». Le brouillon du chat peut préciser l’objectif. Le modèle avec vision reçoit la page, sa capture, la planche, un exemple du catalogue, les annotations et les références jointes. Trois appels en parallèle proposent des dispositions des blocs existants. Cette action conserve les textes, les liens et les photos. Elle ne commande pas de nouvelles illustrations.

Dans le panneau de la maquette, agrandir une proposition, la comparer à l’original, puis choisir une version. Le menu de chaque version permet de la relancer, de la décliner et de reprendre une ligne d’une autre proposition. Le chat permet aussi de demander « Je préfère la B avec les sections de C ». La combinaison apparaît en M. Elle attend un choix comme les autres.

Les essais restent en mémoire sur le serveur, dans une limite de cinq comparaisons. Un redémarrage les efface. Seul le choix est enregistré dans l’historique ordinaire de la page, avec contrôle de la version et du contenu de départ. Le bouton Annuler restaure la page précédente. Si la disposition ou la capture ressemble trop à une proposition déjà prête, la nouvelle est recalculée une fois. Ce contrôle ne mesure pas la qualité du design.

## Capture, en-tête et titre réglables · 14 et 15 décembre 2026

- **Attente après chaque demande.** Depuis 917b1d2, l’enveloppe `div.page-dsfr` empêchait le sélecteur `[data-numero] > main` de la capture d’aboutir : chaque vérification attendait 26 s puis échouait sans image. Corrigé par `[data-numero] main` (1a88122). Mesuré sur un serveur isolé : une demande passe de 57 s à 6,5 s, une capture prend 1,3 s et l’image est jointe. Sur le 5310 relancé, une capture prend 2 s.
- **En-tête et titre modifiables sans sélection.** `Entete` accepte `tailleTitre` (normale, grande, tres-grande) et `styleTitre` (droit, italique) ; `Titre` accepte `tailleTitre` (normale, grande, tres-grande, geante, classes d’affichage du DSFR), `alignement` (gauche, centre, droite) et `styleTitre`. Les mêmes noms servent aux deux composants : avec des noms différents, le modèle les confondait. Un booléen `italique` arrivait en chaîne « true » et a été remplacé par un choix nommé. Trois demandes avec Albert réel sur un serveur isolé ont abouti en 6 à 9 s. Le modèle n’a pas choisi `geante` pour « cinq fois plus grand » ; il faut le demander.
- **En-tête entièrement réglable, menu inclus (15 décembre).** `Entete` repose sur le `Header` de react-dsfr et se décrit dans le gabarit (`lots.mjs`, donc `catalogue.json`) : titre, sousTitre, badge, ministere, marque (standard ou aucune, aussi sur le pied de page), tailleMarque, tailleTitre (jusqu’à geante), styleTitre, couleur, alignement, fond, accesRapides (icône de la liste ou nom d’icône DSFR), recherche, texteRecherche, navigation et rubriqueActive. Un texte ou une liste vide retire la partie. Le menu se règle par `navigation` ; un ancien `NavigationPrincipale` reste valide et s’affiche dans l’en-tête. Avis de Gemini demandé avant : il conseillait de garder Marianne, couleurs et alignement fixes ; l’utilisateur a choisi « tout modifiable ». Vérifié sur un serveur isolé : rendu complet et centré par capture, 10 demandes à Albert appliquées, dont 3 après une seconde tentative (valeurs inventées : `mail`, `standard`, `none`), et démarrage sur une copie des données du 5310. Non vérifié : affichage mobile du menu.
- **Gabarit commun (15 décembre).** `Entete`, `EnteteConnectee`, `PiedPage` et `LiensEvitement` restent identiques sur toutes les pages (`communs` dans `catalogues/dsfr/page.mjs`, appliqué par `Coeur`) : une modification sur une page est recopiée sur les autres, et une nouvelle page reprend ceux en place. `rubriqueActive` reste propre à chaque page. Choix : chaque page garde sa copie plutôt qu’un fichier de gabarit séparé, pour que capture, export et annulation restent inchangés. Une annulation sur la page modifiée annule partout ; une annulation sur une autre page ne touche qu’elle. Test `catalogue.test.mjs`. Vérifié sur une copie des données du 5310 : une demande à Albert sur la page d’accueil a mis le même en-tête sur les 10 pages (premier essai refusé, clé `url` au lieu de `lien`).
- **Menu relié aux pages (15 décembre).** Le modèle du chat reçoit la liste des pages du projet (`lire_projet`) et écrit les liens du menu et des boutons d’accès rapide en `/identifiant` ; en mode Utiliser, l’aperçu ouvre la page. Vérifié : « Fais que le menu de l’en-tête mène aux vraies pages » a donné /home, /search_results et /post_ad du premier coup (13 s) sur une copie des données ; trois clics réels dans l’aperçu ont ouvert les trois pages. Appliqué directement sur le 5310 par `composer`. Non fait : rubrique courante déduite de la page affichée (le rendu ne connaît pas la page active).
- **Gabarit Épure (15 décembre).** `catalogues/dsfr/gabarits/epure/` : `theme.json`, `epure.css`, `DESIGN.md` (avec une structure type en JSON A2UI), `gabarit.json` (bloc-marque masqué sur l’en-tête et le pied, page d’exemple). Choix « Épure » dans « Cadre du projet » de l’onglet Style (outil `appliquer_gabarit`) ; « DSFR d’origine » retire thème, DESIGN.md et réglages. Vérifié sur une copie des données : captures à 1440 px en clair et en sombre (page d’exemple, accueil éditorial), contrastes de 4,54 à 19,29, aller-retour par le menu de la télécommande à 470 px, test `catalogue.test.mjs`. Albert, sur une page vide, « page de présentation du service » : réussite en 97 s après un refus, structure conforme au DESIGN.md, mais affirmations inventées (« éco-responsable », « réservée aux agents »). Corrigés au passage : l’action d’un Bouton devient facultative ; le chat retire le numéro de version que le modèle passait à `composer` (« Version périmée »). Mobile non testé, à la demande de l’utilisateur.
- **Dix gabarits de plus (15 décembre).** Classement : compteur d’installations de getdesign.md (lu le 15 décembre ; Apple premier, déjà couvert par Épure), fiches DESIGN.md de VoltAgent/awesome-design-md (commit f263c87). Argile (Claude), Encre (Vercel), Carnet (Notion), Escale (Airbnb), Nuit (Linear), Indigo (Stripe), Atelier (Figma), Azur (Coinbase), Piste (BMW M), Papier (Cursor). Noms neutres, ni marque, ni logo, ni effet signature (dégradés de Stripe et Vercel, bande tricolore de BMW M). Couleurs ajustées quand le texte tombait sous 4,5:1 (boutons d’Argile, Escale et Papier, gris secondaires). Palettes absentes des sources (sombres le plus souvent, claires pour Nuit et Piste) : déduites et signalées dans chaque DESIGN.md. Polices non hébergées : Inter, Geist ou EB Garamond si installées, sinon polices du système. Impeccable et Taste sont installés comme skills (~/.agents/skills) et ont servi à la relecture. Vérifié sur une copie : captures à 1440 px des 10 gabarits en clair et en sombre, choix dans le menu de la télécommande, test des contrastes. Non vérifié : Albert en dehors d’Épure.
- **Onglet Édition de la télécommande repensé (15 décembre, après avis contradictoire de Codex).** Trois modes : Modifier, Dessiner, Tester la page ; le mode actif reste visible dans l’en-tête depuis tous les onglets (bouton Tester / En test). Modifier : fiche de l’élément touché (chemin cliquable, nom, Modifier par chat, Dupliquer, Supprimer), puis Contenu (champs tirés du contrat du catalogue, champs vides repliés, lien « Au clic »), puis Place et taille (Monter/Descendre déplacent le bloc nommé qui contient l’élément et sortent de son groupe en bout de liste ; « Placer l’élément à droite de / à gauche de / au-dessus de / en dessous de » un repère choisi, par défaut l’élément du dessous ; part de la ligne ¼ à ¾ ; largeur dans son bloc ; hauteur minimale ; rotation). « Ajouter un élément » insère sous l’élément choisi, ou à la fin du contenu avant le pied de page, un composant compatible avec le conteneur (contrat Zod du catalogue et allowedChildren/allowedParents), puis le sélectionne. Dessiner : annoter cette page ou esquisser une nouvelle page, tracés en boutons, et croquis des versions passées en miniature (le calque n’affiche que la version courante, d’où le croquis « disparu » après génération). Aperçu : un clic sur le vide ou sur le fond d’un bloc de mise en page sans texte retire la sélection (avant : la page entière, « root ») ; pendant un glisser, une bulle dit où l’élément arrivera (« À droite de : Titre »). Chat : la pastille de sélection a une croix qui vide la sélection partagée. Suite (même jour) : propriété commune `ombre` (aucune, legere, moyenne, forte) dans `catalogues/dsfr/dimensions.mjs`, réglable dans la section Apparence de la fiche (avec fond et rotation) et par le chat ; survoler une action de la fiche surligne dans l’aperçu le bloc qu’elle touchera ; un « + » sous l’élément choisi dans l’aperçu ouvre « Ajouter » dans la télécommande (les deux fenêtres se parlent par `BroadcastChannel`, `packages/editeur/canal.ts`) ; la pastille du chat nomme les éléments ; l’apparence Clair/Sombre/Auto tient dans une icône au bout des rubriques de Style. Écran de bienvenue (`packages/editeur/Bienvenue.tsx`) : à chaque lancement du serveur (`demarrage` dans `lire_projet`), l’aperçu s’ouvre sur « Dessinez la page. Shape la construit. », avec Esquisser une page ou Continuer ; le projet n’est pas modifié. Recommencer : bouton « Nouveau projet » sur l’écran de bienvenue (confirmation, le projet part dans les archives) ; dans Pages, la section repliée s’appelle désormais « Nouveau projet et archives ». Maquette fermée : l’aperçu signale sa présence toutes les deux secondes sur le canal ; sans signal depuis six secondes, la télécommande affiche « La maquette est fermée · Rouvrir la maquette ».
- **Design par les skills (15 décembre).** Erreur corrigée : les pages d’un plan validé sortaient telles quelles du gabarit `nouvellePage` (titre, paragraphes, boutons empilés), sans aucun design du modèle, et le modèle ne recevait qu’un résumé de 319 mots. Désormais `packages/mcp/guide-design.md` (règles d’Impeccable et de Taste applicables aux composants, sources et licences en tête, environ 1 150 mots) part avec chaque plan, génération et retouche. Après « Valider le plan », `Pages.tsx` appelle pour chaque nouvelle page `mettre_en_forme` (`/llm`, `packages/llm/forme.mjs`) : un seul appel au modèle avec le guide, le brouillon du gabarit et les contrats complets du catalogue ; réponse JSON `{composants,photos}` ; le serveur remet à plat les composants imbriqués, refuse les éléments liés absents, les photos demandées non placées et les adresses d’images inventées, valide avec le catalogue, renvoie l’erreur (élément en cause compris) deux fois au plus, génère les photos placées puis remplace la page (`remplacer_arbre`, nouvel outil MCP, enregistré dans l’historique). En cas d’échec, le brouillon reste et l’atelier le dit. Pourquoi pas le chat à outils : en essai, Albert y annonçait « la page a été entièrement réécrite » sans avoir rien modifié, ou supprimait les sections et le bouton lié. Mesuré sur `albert/openweight-medium` : 2 à 4 minutes par page, 1 à 3 essais. Titres : césure française (`hyphens:auto`) au lieu d’une coupe en plein mot. Non fait : contrôle par le serveur des autres règles du guide (légendes sous les images, cartes presque vides) ; le modèle peut encore les enfreindre.
- **Revue Antigravity (16 décembre), bloquants corrigés.** Une page blanche ne part plus en mise en forme. La légende de `ContenuMedias` devient facultative (le schéma l’imposait, d’où les légendes sous chaque photo). Clés de photos contrôlées (`/images/…`), images inventées refusées quel que soit leur dossier, photo impossible retirée avec son composant. `remplacer_arbre` garde l’en-tête et le pied de page communs. Une page retouchée pendant la mise en forme n’est plus écrasée. L’état de la mise en forme (page, rang, étape, minuteur) s’affiche dans la maquette et la télécommande, et non plus dans le bandeau d’erreur rouge ; un échec donne sa raison. Voir les suites de cette revue en début de document.
- **Déploiement sur un serveur partagé (15 décembre).** Procédure et contraintes dans `docs/lancement.md`, section « Deploy on a shared server » : `npm start` sans bureau, proxy avec authentification et HTTPS (micro), service à la racine d’un nom d’hôte dédié (les chemins du client sont absolus ; un sous-chemin demande une option de base qui n’existe pas encore), flux SSE sans mise en tampon, un projet par serveur. Le dépôt n’a qu’une branche, `main`.
- **Disposition par gabarit et sous-onglets de Style (15 décembre).** Chaque gabarit dispose autrement les pages composées image + texte (`main[data-composition=revue]`) : Argile image à gauche, Indigo image à droite, Escale image à droite dans un cadre, Encre titre centré puis image, Atelier image dans un aplat, Nuit et Papier titre à gauche puis image, Carnet bandeau sombre, Piste et Azur image plein écran avec le titre dessus. Ombre de carte des fiches sources pour Encre, Carnet et Indigo. Les pages libres (Pile, Grille) gardent leur structure. Générateur : `dispositions.py` à côté de `generer.py` (hors dépôt). Style découpé en Design, Palettes, Couleurs, Formes, CSS ; les gabarits y sont des cartes. `essais/atelier/themes.mjs` échoue à l’étape « Applique la palette Nature » tapée dans le chat, déjà avant ces changements.
- **Une police par gabarit (15 décembre).** 8 gabarits sur 10 étaient en Inter : on ne voyait aucune différence de police. Désormais : Argile Lato + EB Garamond, Encre Geist, Carnet Open Sans + Source Serif 4, Escale Plus Jakarta Sans, Nuit Inter, Indigo DM Sans, Atelier Outfit, Azur Poppins, Piste Montserrat, Papier Roboto + Lora, toutes servies par Shape. Un gabarit copie son thème au moment où on le choisit : il faut le choisir de nouveau pour voir sa nouvelle police.
- **Réglages tweakcn dans Shape (15 décembre).** Sans passer par tweakcn.com : 12 thèmes les plus aimés de sa galerie (`packages/themes/communaute.json`, auteurs cités, aucune licence déclarée par la galerie ; trois thèmes à nom de marque écartés), 22 polices Google servies en local (Fontsource, OFL), interlettrage et ombre en six réglages (calcul repris de `live-preview.js`, Apache 2.0), réglettes dans Style. Effet de bord voulu : les gabarits qui demandent Inter ou Geist les affichent désormais réellement (avant, police système). Lien et accents lisibles quand la couleur principale est trop claire (`--primary-texte`).
- **Mise en page portée par le gabarit (15 décembre).** Changer de gabarit change aussi la mise en page de toutes les pages, anciennes comprises, sans Albert : taille et alignement du titre de page, paragraphe d’introduction, espace entre blocs (Pile), gouttière des grilles, proportion et arrondi des images (réglages `--g-ouverture-*`, `--g-rythme`, `--g-gouttiere`, `--g-media-*` dans `commun.css` et chaque `style.css`). Les tailles `.fr-h1`/`.fr-h2` passent en `!important`, car le DSFR les impose ainsi. Une largeur fixée par l’utilisateur (`largeurPct`) est respectée. Albert n’a pas su recomposer une page existante selon la structure du DESIGN.md (essai du 15 décembre : « format invalide », aucun outil appelé).
- **Structure de page par gabarit (15 décembre).** Chaque DESIGN.md impose sa propre structure, en JSON A2UI validé par un test : Argile éditorial à gauche avec exergue et deux cartes ; Encre centré, quatre tuiles et section en deux colonnes ; Carnet centré, cartes teintées et foire aux questions ; Escale recherche et rubriques ; Nuit géant à gauche ; Indigo accroche en 7+5 colonnes ; Atelier aplats et exergue ; Azur accroche et étapes en 6+6 ; Piste capitales, deux grandes cartes ; Papier à gauche avec accordéons. En-tête et pied de page inclus (repris du projet). Le cœur place désormais un ajout sans rang avant le pied de page et jamais avant l’en-tête (`communs.derniers`). Albert suit la structure (Indigo : 7+5 obtenu), mais refuse parfois et donne encore un rang faux une fois sur deux en ajoutant la suite d’une page : à corriger par « déplace ». Trace des arguments d’outils : `A2UI_TRACE=1`.
- **Aiguillage.** « milieu de la page » contenait « lie » et ouvrait un plan de pages (« Plan non créé : Arguments invalides ») ; frontière de mot ajoutée, et « écrans » est reconnu (`\b` ne voit pas « é »). 10 phrases vérifiées hors test automatique : 8 justes avant, 10 après.
- **En-tête DSFR.** « République française » sur deux lignes, d’après les sites gouv.fr et data.gouv.fr : en-tête 117 px, pied de page 85 px.
- **Télécommande.** En-tête sur une ligne avec menu `•••` (Nouvelle conversation, micro, modèles) ; barre d’onglets transparente. Esquisse : pastille dans l’aperçu, micro qui démarre et termine l’esquisse sur une page vide en mode Annoter, carte d’esquisse dans le chat. Images générées en 512×512 par défaut. Visionneuse ajustée à la fenêtre.
- **Tests exécutés.** `npm test` 40/40 sur 4c2bca8.
- **Non vérifié.** Une demande complète depuis la télécommande de l’utilisateur après la relance ; l’attribution des phrases aux formes d’esquisse avec une vraie voix.
- **Questions ouvertes.** 512×512 même quand le modèle choisit le paysage ; en-tête complet comme data.gouv.fr (connexion, recherche, menu) ; hauteur maximale des images générées ; un chat par page ; renommer le dossier local ; refaire la vidéo de démonstration, qui montre encore A2D.

## Refus de la télécommande corrigés · 14 décembre 2026

Constat sur le projet « petites annonces » : chaque demande échouait par « Modification refusée ».

- Un `ChampSaisie` sans `valeur` faisait rejeter tout le lot ; `valeur` est désormais facultative et le champ reste libre.
- Le module LLM vérifie le lot par `verifier_modifications` et rend l’erreur exacte au modèle pour une seconde tentative.
- Sur la page d’accueil, toute demande prépare un plan ; un lien de plan vers une page inexistante est écarté, et l’échec d’un plan s’affiche dans la conversation.
- Au démarrage, un projet sans page `maquette` était pris pour vide et archivé ; le test compte désormais les pages. La page active retombe sur la première page après un redémarrage.

- **Tests exécutés.** `npm test` 30/30, dont `llm.test.mjs` (seconde tentative, champ sans valeur, lien écarté).
- **Observé dans Chromium avec Albert réel**, serveur isolé : la phrase « Je veux créer un projet de petites annonces… Fais-moi la page d’accueil » produit un plan appliqué, accueil retiré.
- **Non observé avec Albert réel** : la seconde tentative après un refus du catalogue.

## Page d’accueil et nouveau projet · 14 décembre 2026

Un projet neuf, et le premier lancement d’un atelier vide, s’ouvre sur une page d’accueil : logo Shape, explication et trois exemples de demandes, avec les composants du catalogue (`catalogues/dsfr/page.mjs`). Le serveur MCP la retire dès que `valider_plan` ou `creer_surface` crée une première vraie page, même retouchée ; les liens qui y menaient deviennent `@retour`, et l’annulation du plan la rend. Dans la télécommande, « nouveau projet », écrit ou dicté, ouvre la confirmation de l’onglet Pages.

- **Tests exécutés.** `essais/produit/accueil.test.mjs` : création, retrait, conservation si modifiée, lien converti, annulation, création directe par `creer_surface`.
- **Observé dans Chromium avec Albert réel**, serveur isolé : accueil au premier lancement ; « Nouveau projet » dans le chat, confirmation, archive ; « Crée une page Contact… » : plan proposé, appliqué, accueil retiré, lien Retour converti en `@retour`, maquette sur Contact. Rendu vérifié à 1 440, 1 024 et 420 pixels de large.

## MCP sans modèle et module LLM · 14 décembre 2026

Le serveur MCP n’appelle plus aucun modèle et ne demande aucune clé : ses outils lisent, valident, enregistrent et appliquent. Le chat, la transcription, l’interprétation des dictées et la proposition de plans vivent dans `packages/llm/`, un client du MCP comme Claude Code. La télécommande les appelle par `POST /conversation` et `POST /llm`. `npm run mcp` lance le MCP seul, sans chat ni dictée.

- **Tests exécutés.** `npm test` : 26 sur 26. `essais/produit/llm.test.mjs` vérifie qu’aucun fichier de `packages/mcp` n’appelle le réseau ni n’importe le module LLM, qu’une dictée complète s’enregistre et s’applique par le MCP sans aucun appel réseau, et que le module LLM ne passe que par les outils MCP.
- **Même requête au modèle.** Pour une même prise, la requête d’interprétation envoyée par l’ancien code et par le nouveau est identique octet pour octet (27 372 octets, capture comprise).
- **Voix synthétique et Albert réel.** [12](../essais/atelier/12.txt) : transcription, question, précision, refus de l’ancienne proposition, application, refus de la répétition. `reponse.mjs` dans le navigateur : réussi au second essai ; au premier, le modèle avait omis `mode:"jourNuit"` pour le bouton jour/nuit.
- **Observé.** Serveur `--mcp` lancé avec une adresse de modèle invalide : il démarre, `/llm` et `/conversation` répondent 404. Atelier complet : le chat a renommé le titre avec Albert ; `preparer_plan` par `/llm` a proposé une page sans la publier.
- **Non vérifié.** La proposition de plan déclenchée depuis la télécommande dans le navigateur, et les autres essais vocaux de `essais/atelier` passés en mode complet (`10`, `11`, `dictee`, `survol`, `composition`, `reprise-voix`, `gallery`).

## Apparence et identité

Le projet s’appelle Shape (d’abord A2DSFR, puis A2D) ; son dépôt GitHub est [bacoco/Shape](https://github.com/bacoco/Shape), et GitHub redirige les anciennes adresses. Les clés de stockage du navigateur (`a2d:discussion:`, `a2d:discussion-projet:`, `a2d-esquisse`, `a2d.print.v1`), les noms de fenêtres et de sessions de navigateur, la signature du service (`a2dsfr.duo`), les identifiants de catalogue `https://a2dsfr.example/…` et le chemin `/assets/a2d.svg` gardent leur ancien nom pour que les projets et brouillons déjà enregistrés restent lisibles. Le catalogue DSFR sert d’exemple par défaut. L’identité de la télécommande est indépendante du thème du prototype. Les identifiants internes des anciennes sessions restent compatibles.

Le quatrième onglet Style contient les 42 palettes intégrées à tweakcn, la recherche, les couleurs claires et sombres et les exceptions. Voir [leur provenance](../packages/themes/README.md). Le mode d’origine suspend les personnalisations de thème. Les propriétés déjà saisies sur les composants restent dans le document. Le bouton de restauration globale efface les personnalisations du thème.

Les essais `essais/atelier/themes.mjs` et `essais/atelier/prototype.mjs` couvrent la palette Nature dans Chrome et le pilotage des onglets. La prise de son et la conformité de chaque combinaison ne sont pas attestées par ces essais.

## Télécommande du prototype · 13 décembre 2026

Le duo lancé par `npm run atelier` regroupe le logo et les commandes dans Chat, Édition, Pages et Style. La barre du bas garde Annuler, Rétablir, Utiliser et le micro. En mode Utiliser, la fenêtre principale affiche le seul prototype. Les anciens écrans de travail autonomes conservent leurs commandes.

Dans Pages, créer une page vide, dupliquer, renommer, relier les écrans ou ouvrir un PRD texte, Markdown ou JSON. Le modèle propose une première structure avec titres, texte, boutons et navigation au clic. Relire et modifier avant de valider. Les demandes de création de page reconnues dans la conversation ouvrent aussi cette relecture.

Voir [le pilotage MCP](technique.md#piloter-les-deux-fenêtres-avec-mcp) et `essais/atelier/prototype.mjs`. L'essai avec Albert a produit deux liens pour une page de confirmation. L'essai navigateur indépendant teste le clic et le changement de page. La prise de son réelle reste à vérifier dans ce nouveau duo.

## Déplacements et attente dans la télécommande · 13 décembre 2026

Les lignes de départ et d’arrivée se rééquilibrent après un déplacement. L’avertissement hors sélection nomme le bloc et propose de garder ou d’annuler le changement. Les deux fenêtres de l’atelier se placent côte à côte sur grand écran.

Dans la télécommande, le bouton **+** joint jusqu’à quatre références numérotées PNG, JPEG ou WebP de 5 Mio chacune ou la planche de référence à la prochaine demande écrite. La croix retire la pièce avant envoi. Pendant l’analyse, la roue tourne autour de trois points et la directive reste visible sous le micro. L’essai `essais/atelier/image-chat.mjs --albert` a reçu une description du fichier envoyé avec Gemma 4.

Sous 300 px, la télécommande regroupe les réglages sur une ligne et place les boutons sous le texte dans la zone de saisie. Le statut du micro reste accessible aux lecteurs d’écran. Voir `essais/atelier/micro-etroit.mjs` et `essais/atelier/attente-chat.mjs --etroit`.

Dans la télécommande, Entrée envoie la demande et Maj + Entrée insère une ligne. Le bouton Télécommande ramène le curseur dans la saisie. L’essai `essais/atelier/retour.mjs` vérifie le brouillon et la sélection dans les modes Montrer et Annoter.

Dans la télécommande, une demande écrite remplace le micro par la roue pendant la requête, même micro coupé. La directive envoyée reste visible sous la roue, même si on prépare un autre message. Pour la voix, elle apparaît dès réception de la transcription. Le bouton d’envoi indique aussi l’attente. Une instance lancée sans clé Albert ne récupère pas automatiquement les identifiants d’un lancement ultérieur.

Essais dans `essais/atelier/` :
- `homogene.mjs`, à la souris puis avec `--albert` et Gemma 4. Trois colonnes de 328 px, chacune avec 304 px de contenu.
- `attente-chat.mjs` suspend le départ de la requête pour mesurer la rotation, puis vérifie le retour au repos après un refus du serveur sans clé. Essai distinct avec Albert configuré, demande écrite « fond en jaune » et fond observé dans Chrome en RVB (254, 246, 227).

## Dépôt sous un bloc et extension de colonne · 13 décembre 2026

**Observé sur eeac89b**. Six pixels sous le paragraphe, le dépôt laissait le bloc dans sa colonne. Tirer de 405 px gardait la répartition 4/4/4.

**Test exécuté avec agent-browser et le MCP autonome**. Après construction, lancer [le scénario](../essais/atelier/etendre.mjs) avec `node essais/atelier/etendre.mjs`. Le [dépôt sous le texte](../essais/atelier/dessous.png) fonctionne aussi en bordure. Le [titre élargi](../essais/atelier/etendu.png) occupe 8 unités et ses voisins 2 chacun. La mesure de l’aperçu central correspond au rendu à un pixel près. Le test vérifie aussi la poignée gauche, la pleine largeur, l’annulation et le dépôt dans un bloc de hauteur minimale imposée. Voir les [mesures](../essais/atelier/etendre.txt). La largeur se partage à l’échelle de la colonne. Les autres blocs empilés dans cette colonne suivent sa largeur.

## Déplacement et dimensions · 13 décembre 2026

Sur 6ffdb04, le MCP refusait l’opération `placer`. Le [guide](technique.md#déplacer-et-redimensionner) décrit les nouveaux gestes, accessibles dans Montrer puis Déplacer. Les 60 contrats exposent la largeur et la hauteur minimale. Le rendu peut dépendre de la taille naturelle du contenu.

**Test exécuté et observé avec agent-browser**, serveur MCP autonome sans modèle. Après construction, lancer `node essais/atelier/dimensions-page.mjs`. Le [test](../essais/atelier/dimensions-page.mjs) mesure trois blocs de 408 px puis 306, 612 et 306 px. En omettant le dépôt à droite, le test échoue avec deux colonnes au lieu de quatre dans la page. Voir la [capture](../essais/atelier/dimensions-page.png) et les [résultats](../essais/atelier/dimensions-page.txt). La poignée et la saisie ont été essayées sur des exemples, sans revue visuelle exhaustive des 60 composants. La dictée de ces nouveaux gestes reste à vérifier avec Albert.

## Commandes des variantes · 13 décembre 2026

La [fiche locale](../.agents/skills/atelier-shape/SKILL.md) guide la conception des commandes. Elle ne modifie ni le catalogue DSFR ni les consignes du modèle.

**Observé avec agent-browser**. Sur 5f1aa12, le menu proposait un sélecteur sans destination. Le [test 14](../essais/atelier/14.mjs) vérifie désormais la [première copie](../essais/atelier/variantes-vides.png), la [sélection](../essais/atelier/variantes-creees.png), le doublon, la comparaison et la copie d’un groupe. Une panne simulée vérifie la conservation de la saisie. Voir les [résultats](../essais/atelier/variantes.txt). La génération par axe est décrite dans la section du 16 décembre.

## Traitement après relâchement · 13 décembre 2026

Sur 4ad2318, le micro restait dessiné pendant le traitement. Une [couronne](../essais/atelier/traitement.png) le remplace maintenant dès le relâchement. Elle reste fixe si la réduction des animations est demandée.

**Observé avec agent-browser**. Le [test](../essais/atelier/traitement.mjs) sur signal simulé vérifie la position, la rotation, le mode réduit et le retour au micro après erreur. Avec une voix synthétique et Albert réel, la [dictée](../essais/atelier/dictee.mjs) vérifie la présence de l’indicateur pendant la transcription, l’analyse et la mise à jour, puis son retrait et le titre bleu. Voir les [résultats](../essais/atelier/traitement.txt).

## Démarrage du micro · 13 décembre 2026

Sur 42c81b3, la télécommande indiquait « Prêt » avant l’ouverture du micro. Elle le prépare désormais au chargement si le navigateur a déjà donné accès au périphérique. Sinon, utiliser Activer. Couper libère le micro et garde ce choix au rechargement dans la fenêtre. La synchronisation entre fenêtres utilise BroadcastChannel. L’enregistreur démarre localement avant la demande de prise au MCP. L’audio part après le relâchement.

**Observé** sur un micro physique après rechargement, état Prêt et bouton Couper. **Test simulé** avec une ouverture de 700 ms et un retard MCP de 550 ms, [deux démarrages locaux](../essais/atelier/veille-instant.txt) sous 3 ms, mesurés jusqu’au retour de MediaRecorder.start. Cela ne mesure ni le premier échantillon ni le délai du modèle. **Albert réel, voix synthétique** pour la [dictée](../essais/atelier/veille-dictee.txt), les [réponses](../essais/atelier/veille-reponse.txt) et les [deux fenêtres](../essais/atelier/veille-duo.txt).

## Modifier la page et ses composants · 13 décembre 2026

**Lu sur 74ffe52**. La page ne déclarait aucune propriété de fond. Une sélection limitait le chat à la retouche du seul élément sélectionné. Une question sans liste d’opérations pouvait apparaître comme une panne.

**Observé avec agent-browser**. L’essai [fond](../essais/atelier/fond.mjs) avec `--voix` utilise une voix synthétique et Albert réel. Au relâchement, « couleur du fond en couleur crème » a donné une retouche de la racine. Le navigateur a affiché #fbf6ed en thème clair. Après annulation, avec le titre sélectionné, une demande écrite a changé le fond, renommé le titre et ajouté un paragraphe en une version. Voir la [capture](../essais/atelier/fond.png) et la [sortie Albert](../essais/atelier/fond.txt).

**Test exécuté sans chatbot**. Le [parcours MCP](../essais/atelier/fond-mcp.txt) contrôle aussi le retrait et le retour du bouton, puis l’annulation groupée des largeurs de deux colonnes. Les 16 tests automatisés passent. Les réponses invalides du modèle sont simulées dans les tests. Le micro physique et toutes les combinaisons des 60 composants restent à vérifier.

## Saisie permanente de la télécommande · 13 décembre 2026

Le champ reste accessible sous le micro. La bulle affiche la discussion et les options. Les commandes MCP ouvrir_chat et fermer_chat pilotent ce volet. Une question vocale en attente propose le champ de réponse en priorité. Le mode MCP autonome conserve son fonctionnement sans chat.

**Observé avec agent-browser** sur six dimensions. À 400 × 708 et 400 × 777, le bouton mesure 314 × 314 pixels et garde sa position après ouverture et fermeture. Voir [saisie](../essais/atelier/saisie.png), [discussion ouverte](../essais/atelier/saisie-ouverte.png) et [mesures](../essais/atelier/saisie.txt). Le test de saisie vérifie aussi le retour du serveur sans clé. Le test de précision avec Albert réel utilise une voix synthétique.

## Capture de la maquette et choix du modèle · 13 décembre 2026

Le chat et la dictée utilisent Gemma 4 sur Albert par défaut. Voir le [choix du modèle et du mode visuel](technique.md#choisir-le-modèle). La racine sélectionnée désigne la page entière. Le catalogue accepte `alignerAvec` pour placer le bouton jour/nuit à droite d’un enfant direct du contenu principal.

**Observé avec agent-browser et Albert réel** sur la page de suivi avec le bouton initialement en haut. L’écart vertical entre les centres du lien Accueil et du bouton passe de 62 à 0 pixel à 1 280 pixels de large dans le chat avec et sans image et en dictée avec image. Voir [avant](../essais/atelier/avant-alignement.png), [après](../essais/atelier/apres-alignement.png) et [sorties](../essais/atelier/vision.txt). Rejouer `node essais/atelier/vision.mjs`, puis avec `--texte` ou `--voix`. Le parcours vocal sur macOS simule le micro avec une voix synthétique. Le maintien puis le relâchement, la transcription et l’interprétation sont exécutés. Ajout et ouverture d’un accordéon également observés. Le micro physique reste à vérifier.

**Tests et simulation**. [Tests Node](../essais/produit/tests-vision.txt) avec une API locale simulée pour le changement d’adresse, la séparation des clés, les annotations et le refus explicite d’image. [Simulation dans le navigateur](../essais/produit/simulation-vision.txt) avec planche et contrôle après modification. Aucun autre fournisseur distant essayé.

## Maintien uniquement · 13 décembre 2026

La télécommande enregistre uniquement pendant un appui. Préparer garde le périphérique ouvert sans enregistrer. La perte de focus annule la prise. Sélectionner les objets avant de parler. L’assistant vocal est reporté.

**Tests avec agent-browser.** [Aucun envoi anticipé](../essais/atelier/commandes.txt), [abandon sur erreur et rechargement](../essais/atelier/instant.txt), [relâchement à la souris](../essais/atelier/dictee.txt) et [réponse au clavier](../essais/atelier/reponse.txt). Les deux derniers essais utilisent une voix synthétique et Albert réel. Les essais historiques 10, 11, parcours et survol nécessitent le mode continu de e07ac6a. Changer de fenêtre pendant le maintien annule la prise et ne reproduit plus ces parcours.

## Micro préparé et appuis brefs · 13 décembre 2026

**Observé sur une entrée physique.** L’ouverture du périphérique pouvait prendre plusieurs secondes. Préparer garde le flux local ouvert pendant la session. Couper, changer de micro ou fermer la fenêtre le libère. Deux démarrages de l’enregistreur local ont pris moins de trois millisecondes après préparation. Cette mesure ne porte ni sur le premier échantillon de voix ni sur le temps de réponse d’Albert.

**Incident observé avant le filtrage.** Pendant un contrôle de démarrage avec abandon prévu, une prise de 164 ms a été transcrite. Le geste à l’origine de cet envoi reste inconnu. Une prise ultérieure de 136 ms a produit une réponse sans rapport avec la demande et a prolongé une question. Le mode Maintenir abandonne désormais les prises de moins de 250 ms et celles sans signal détecté par le vumètre. Le seuil est un choix de l’atelier. Un bruit assez fort peut encore être pris pour de la parole. La transcription demande le français.

- **Tests avec micro simulé.** [Clic court et silence](../essais/atelier/clic.txt), [préparation, abandons, coupure et rechargement](../essais/atelier/instant.txt), [dimensions des deux fenêtres](../essais/atelier/dimensions.txt).
- **Voix synthétique et Albert réel.** [Ajout au relâchement](../essais/atelier/composition.txt) et [réponse après un clic bref](../essais/atelier/reponse.txt). Le clic ne remplace plus la question initiale. La correction reste à confirmer avec une phrase prononcée sur le poste.

## Propriétés repliées · 13 décembre 2026

**Observé avec agent-browser en mode duo.** Le bouton en haut à droite rend la largeur à la maquette. La sélection, Option + clic et deux annotations successives fonctionnent panneau fermé. Les deux textes ont été relus via le MCP et insérés dans la discussion. Voir [le contrôle](../essais/atelier/objets.txt). Sur une fenêtre étroite, le panneau ouvert passe devant la page.

## Installation par Claude Code · 13 décembre 2026

**Essai réel sur macOS depuis un dossier vide.** La phrase du README a suffi à Claude Code pour récupérer e6b1c2d et lancer l’atelier sur un port libre. Git, Node 24, npm et Claude Code étaient déjà disponibles. Claude Code a signalé une coupure de connexion au premier lancement puis a relancé la commande sans intervention. La cause reste inconnue. [Contrôle indépendant après lancement](../essais/atelier/installation.txt) avec agent-browser et le MCP, deux fenêtres, titre visible et télécommande prête en mode maintien. Cette installation a été testée sans clé Albert.

## Fenêtres en mode application · 13 décembre 2026

Le [guide de lancement](lancement.md) indique comment préparer une installation locale depuis le dépôt. Le navigateur est téléchargé séparément par la commande du projet. Aucune installation globale d’agent-browser requise. L’accès à Albert reste facultatif et séparé.

**Observé sur macOS avec une session graphique.** La première ligne de la [trace](../essais/atelier/application.txt) donne la hauteur hors contenu avant modification sur acf4328, soit 143 pixels pour la maquette. Avec Node 24, un dossier utilisateur temporaire et un chemin de commandes sans agent-browser global, les deux fenêtres ont chacune 32 pixels hors contenu en mode application. Ce contrôle mesure le cadre. Les captures de contenu ne montrent pas les barres du navigateur. Les deux réouvertures, la relance sans doublon et une capture PNG par MCP ont réussi. Les dix tests passent. Linux et Windows restent à essayer. L’audit npm signale cinq dépendances de gravité élevée dans les chaînes A2UI et Zod. Aucune mise à niveau automatique.

## Maintien et compositions · 13 décembre 2026

- **Observé avec agent-browser, son synthétique et Albert réel.** Le micro démarre en mode Maintenir. Au relâchement, le titre est devenu bleu dans [un essai](../essais/atelier/dictee.txt). Dans [un autre](../essais/atelier/composition.txt), un accordéon ajouté en fin de page a révélé le texte demandé au clic. Le modèle a aussi produit un nom accentué rejeté lors d’un essai. Le MCP accepte désormais cette variante si un seul nom du catalogue correspond. L’interprétation reste variable. Un parcours à deux retouches a demandé une précision avant de réussir lors d’un autre essai.
- **Test avec micro simulé.** [Espace maintenu](../essais/atelier/commandes.txt), Entrée et une demande d’envoi MCP ne déclenchent aucun envoi. L’aperçu audio est réservé au mode Continu.
- **Test MCP sans modèle.** [69 éléments de 59 types](../essais/atelier/ajouts.txt) ajoutés sans identifiants, avec leurs enfants, puis annulés. Le test fournit les propriétés. La génération vocale de chaque type et le micro physique restent à vérifier.

## Réponses vocales et ajouts · 13 décembre 2026

À partir de 08558e6, une nouvelle prise pouvait perdre le fil de la question. Les opérations vocales se limitaient aux retouches et déplacements. Le micro sert maintenant à répondre tant que la question est affichée. **Nouvelle demande** quitte cet échange. La conversation vocale reste en mémoire pendant la session. Une modification de la page entre deux prises invalide la réponse.

- **Observé dans Chromium avec une voix synthétique et Albert réel.** Après une demande de couleur, abandon de la première réponse, sélection d’un autre objet puis réponse « bleu », le titre initial est devenu bleu. Une seconde demande a ajouté le bouton jour et nuit en haut à droite, sans identifiant fourni. Le test a contrôlé l’icône, le fond, le retour au jour et le retrait du bouton sans perdre le titre. Voir [réponse](../essais/atelier/reponse.txt).
- **Test MCP sans chatbot.** Avec un en-tête existant, le bouton rejoint le service. Un ajout dans une colonne est refusé pour ce mode. L’annulation du bouton conserve le texte ajouté dans le même lot. Voir [en-tête](../essais/atelier/entete.txt).
- **Limites.** Au premier essai, le modèle a déduit à tort une fonction à partir du seul emplacement. La consigne lui demande désormais de préciser le rôle dans ce cas. L’interprétation du langage reste variable. Aucun essai au micro physique. Session locale sur 5331 avec une copie des composants et données de la maquette de 5330, sans reprise de son historique. Les anciennes instances sont préservées.

## Commande vocale directe · 13 décembre 2026

La révision 1fb0f97 arrondit les commandes de la maquette. Les captures [édition](captures/edition.png) et [annotations](captures/annotation.png) montrent les deux états. Le test compare les styles de six éléments de la page DSFR dans la maquette et dans la page seule. La couleur du titre est facultative et ne change que sur demande.

- **Observé, voix synthétique et Albert réel.** Dans [dictée](../essais/atelier/dictee.txt), le relâchement du bouton de la souris a déclenché la mise en bleu du titre. Le premier essai avait redemandé une couleur déjà donnée. Après correction de la consigne du modèle, la couleur calculée est passée au bleu puis a retrouvé sa valeur initiale après annulation. L’aperçu a affiché du texte pendant la prise. Un abandon n’a créé aucune version.
- **Test avec Albert réel.** Dans [duo](../essais/atelier/duo.txt), une demande incomplète a laissé la page intacte. La [question](captures/question.png) puis la réponse ont été transmises pour interprétation. Les deux retouches par [survol](../essais/atelier/survol.txt) et par [clics et dessin](../essais/atelier/parcours.txt) ont été appliquées directement, sans confirmation. Le second scénario a annulé uniquement la première. Un [client MCP sans chatbot](../essais/atelier/12.txt) a appliqué la dernière interprétation et vérifié le refus d’une ancienne réponse et d’une répétition.
- **Limites.** La transcription provisoire arrive par extraits de quatre secondes plus le délai de traitement. Elle peut couper des mots. Les retouches et déplacements attendent la transcription finale. Le catalogue contrôle la validité des opérations, sans garantir que le modèle a compris l’intention. Le micro physique n’a pas servi aux essais automatisés. Les dix tests locaux et la construction passent.
- **Session locale.** Les deux fenêtres ont été lancées avec le nouveau serveur sur 5330. Le serveur historique sur 5310 ne connaît pas les nouveaux outils. Le préserver pour les travaux en cours. Les deux instances ont des données distinctes. Aucun déploiement.

Les rubriques suivantes décrivent les étapes antérieures. L’application directe remplace l’ancienne confirmation systématique.

## Télécommande · 13 décembre 2026

Depuis la révision 9227da2, les commandes ont été arrondies. La durée et les temps associés aux objets restent disponibles côté serveur. La télécommande affiche les phrases et leurs cibles sans chronomètre ni millisecondes.

- **Test avec entrée simulée.** Dans Chromium, [commandes](../essais/atelier/commandes.txt) mesure le diamètre du centre, son alignement et l’opacité du halo pendant une prise silencieuse. La pulsation cesse en pause et à l’abandon. Elle reprend avec la prise. Si le système demande de réduire les animations, la pulsation est désactivée par la feuille de style.
- **Observé avec une voix synthétique et Albert réel.** [Duo](../essais/atelier/duo.txt) vérifie que la durée et les instants des clics excluent la pause. La vague se fige puis réagit de nouveau au son. Les six captures de la télécommande ont été renouvelées. Aucun essai au micro physique.

## Atelier à deux fenêtres · 13 décembre 2026

Le [README](../README.md#piloter-la-maquette-depuis-claude-code) présente le produit et huit captures. Les commandes se trouvent dans le [guide de lancement](lancement.md) et le [guide technique](technique.md). Révisions 787c012 et f80f36a sur main. Le DSFR est réservé au rendu de la page. Les commandes de l’atelier ont leur propre présentation.

- **Exécuté et observé.** La phrase du README a lancé Claude Code en mode non interactif dans un dossier vide. Claude a cloné le dépôt public, installé les dépendances, construit l’application et démarré les deux fenêtres avec agent-browser. Le serveur déjà présent sur 5310 est resté actif. L’essai a utilisé 5311, sans clé Albert. Une deuxième session Claude Code avec uniquement le MCP HTTP a renommé le titre, choisi Maintenir et déplié la discussion. Le titre et les contrôles ont été relus dans Chromium. La relance a conservé les deux fenêtres et la retouche. Voir [la sortie](../essais/atelier/lancement.txt). La première session utilisait le client MCP du dépôt. Aucune inscription permanente dans Claude.
- **Exécuté et observé.** Option + clic puis Sélection objet ont créé deux annotations sur la page de dépôt de justificatif. Les deux fils ont été repris dans la discussion dans l’ordre. Voir [objets](../essais/atelier/objets.txt). Le bouton Déplacer active les déplacements dans la maquette hors dictée.
- **Entrée simulée, Albert réel.** Voix synthétique française injectée dans le navigateur, enregistrement par MediaRecorder. Le mot témoin et le clic pendant la pause sont absents du résultat. Le maintien puis le relâchement ont envoyé la prise. Le brouillon a survécu au repli et Albert a modifié le titre via MCP. Voir [duo](../essais/atelier/duo.txt) et [commandes](../essais/atelier/commandes.txt).
- **Survol sans clic.** Avec la même méthode, Albert a transcrit deux demandes. Les deux objets survolés ont été associés aux segments, puis les deux changements proposés et observés après acceptation. Voir [survol](../essais/atelier/survol.txt). Un premier essai avait placé les deux mouvements dans le premier segment. Le test vérifie maintenant chaque segment séparément. Un test local traite également le pointeur déjà posé avant la phrase. Les correspondances restent à relire, surtout si la souris traverse plusieurs objets.
- **Observé avec agent-browser.** À partir de d18722a, la télécommande propose Micro central, Console et Bandeau. Le premier essai à 400 × 617 coupait la discussion pendant la prise. Après correction, le bouton est visible en pause et en maintien. À 400 × 686, le bouton Envoyer tient dans la discussion ouverte. Les styles du titre, du paragraphe et du bouton de la page DSFR ont été comparés dans la maquette et dans la page seule.
- **Test avec entrée simulée.** Le navigateur énumère les micros pendant l’autorisation temporaire puis libère la piste. Le choix reste verrouillé pendant la prise. Les 112 graduations réagissent au niveau mesuré sur 4 096 échantillons. Le test compare les hauteurs pendant la prise et pendant la pause. Les tests locaux couvrent le silence, la décroissance et le relief du cercle.
- **Limites.** Pas de test avec un micro physique ni de commande de démarrage silencieux du micro. Les captures de la maquette et de la télécommande proviennent de scénarios de démonstration distincts. La page initiale est un exemple de composition, sans envoi réel de fichier. Développement sur le serveur. La construction et les dix tests locaux passent.

Les étapes ci-dessous décrivent les versions précédentes.

## Deuxième cycle · état du 13 décembre 2026

Travail local sur main. Le plan du deuxième cycle est dans 44abe95.
Chaque étape a reçu une relecture indépendante. Les essais, scripts et sorties
se trouvent dans [essais/atelier](../essais/atelier/). Voir le [démarrage](../README.md).
La démonstration de cette session a utilisé le port 5298 et la surface demo.
Une ancienne instance sur 5187 a été laissée intacte. Vérifier les processus
avant de reprendre. Les pages servies depuis dist changent à la compilation.

| Étapes | Révisions et résultats |
| --- | --- |
| 1 et 2 | f6ecd17 et 492b076. MCP sans conversation, découverte par le SDK, lectures du chatbot par outils et ressources. Création et retouche avec Albert réel. Correction d’erreur et mode JSON simulés. |
| 3 et 4 | 197aaab et ba707f4. Éditeur autonome, fenêtres ouvertes depuis l’interface et actualisation de deux vues après fermeture de la discussion. |
| 5 et 6 | 3233bb1 et 10ece62. Bouton groupé, cellule, onglet, parent, sélection multiple et chemins dans Libre. Déplacement dans la page, repère calculé et retour au clavier. |
| 7 et 8 | b479eb1 et badcb3b. Cinq tracés, fil de commentaires, sélection et révision partagées. Conflit refusé et relecture après réouverture. |
| 9 à 12 | 51ac918, 463aa82, 23fe14a et 3c4d595. Transcription et interprétation réelles sur Albert. Entrée synthétique. Abandon, changement de vue, clics et demande de précision. |
| 13 à 15 | 057af25, 3583119 et 7f09618. Aperçu des propriétés, acceptation groupée et individuelle, rejet et annulation ciblée. Copie entre variantes. Trois démarrages, conflit de sauvegarde et refus de validation détaillé. |
| 16 | [Albert](../essais/atelier/16-albert.txt), [Codex](../essais/atelier/16-codex.txt) et [Claude Code](../essais/atelier/16-claude.txt) ont modifié le titre à partir de la remarque. Comparaison des composants et données, puis lecture du titre dans Chromium. Pour les deux clients externes, serveur sans chatbot et route de conversation absente. |

### Voix et gestes

Le [parcours](../essais/atelier/parcours-final.txt) emploie la commande agent-browser.
Un flux audio de synthèse remplace le micro physique. Les clics, le cercle,
l’enregistrement, la transcription, les propositions et le rendu sont exécutés.
Le titre et le bouton ont changé après accord. L’annulation du premier a gardé le
second. La discussion a repris la dictée sans envoi automatique.
Les essais [Codex](../essais/atelier/reprise-codex.txt) et
[Claude Code](../essais/atelier/reprise-claude.txt) ont chacun relu une prise
avec deux « ça » et deux clics rejoués, proposé, appliqué et annulé sur le même
identifiant de proposition. Les versions 2 et 3 et le rendu final
sont contrôlés. L’accord porte sur ces écrans d’essai uniquement.

### Rejouer et limites

- npm test et npm run build. Depuis la racine, lancer chaque script numéroté avec Node. Pour 02, voir simulation.mjs et albert.sh du premier cycle. Pour 16.mjs, passer albert, codex ou claude. Pour reprise-voix.mjs, passer codex ou claude. Ces essais appellent les services réels avec des comptes déjà connectés. Utiliser uniquement des données de démonstration. Les scripts vocaux nécessitent macOS, say, afconvert et ALBERT_API_KEY côté serveur. Le micro physique reste à essayer.
- Un seul écran par prise. Les gestes sont collectés dans les vues de cet écran et transmis au serveur à l’arrêt. Déplacement physique entre moniteurs, précision au mot, interactions sur toutes les variantes et longues prises non vérifiés. Les dessins sont proportionnels à la scène de leur version. Un changement de largeur peut déplacer le contenu sous le tracé.
- Le passage silencieux de 1 802 ms a donné 40 ms entre segments. [Erreur observée](../essais/atelier/homophone.txt) sur « Confirmer », transcrit « confirmé ». Vérifier les cibles et le texte. Les segments ambigus restent à préciser. L’[essai de deux extraits](../essais/atelier/extraits.txt) avec Python 3 et Albert a séparé deux phrases synthétiques en coupant au milieu de deux clics simulés, dans le silence connu. Cette mesure ne garantit rien en parole continue. Le produit garde le fichier entier pendant le traitement. La proposition vocale couvre les propriétés et déplacements sur un écran existant. La dictée libre passe par la discussion. La parité ne couvre pas toutes les combinaisons d’outils.
- Le serveur local n’authentifie personne. Un seul processus par dossier de sauvegarde. Un arrêt brutal pendant l’écriture peut laisser un verrou. Les 50 versions, sélections, annotations et propositions ordinaires sont locales. Le fichier audio n’est pas écrit sur disque par le serveur. Les prises et les propositions liées à une prise ne sont pas restaurées. Les changements acceptés le sont. Ne pas publier les données locales.
- Le test historique des gestes a révélé une sélection perdue après déplacement. Corrigé et rejoué avec [contrôle de la sélection](../essais/atelier/fenetres.txt). Une cible interne avec chemin doit être resélectionnée après changement de version.
- Le compte rendu non suivi dans le dossier de jonction précède ce cycle. Il est resté hors des commits.

## Premier cycle · état historique et preuves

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

## Limites observées à la fin du premier cycle

- Serveur local sans authentification ni persistance. Historique de 50 versions par écran. Listes d’enfants statiques. Entrées limitées à 256 Kio, 512 entrées par collection et 32 niveaux. npm a signalé cinq alertes élevées dans l’arbre de dépendances figé. Les limites ne constituent pas une preuve de correction de ces alertes.
- L’essai réel établit un parcours simple, sans taux de réussite généralisable. Les mesures de la campagne 0a, l’effet comparé de la planche, la diversité de trois propositions et les performances sur grandes surfaces restent à étudier. Le mode JSON direct est essayé en simulation. Les actions du rendu sont reçues et signalées sans déclencher seules un appel au modèle.
- Les repères des conteneurs peuvent se superposer. La structure permet de sélectionner aussi les enfants rendus par un tableau de propriétés. Le panneau édite les valeurs simples et les variantes. Une sélection locale limite le chatbot à la retouche de cet identifiant. Les gestes directs n’appellent pas le modèle.
- Voir la [portée du catalogue](../catalogues/dsfr/README.md). Les bêtas sont des compositions de maquette. Le bloc-marque (Marianne, « République française » sur deux lignes, devise) est actif dans le catalogue DSFR depuis le 14 décembre 2026, à la demande de l’utilisateur : chaque nouvelle page porte un en-tête et un pied de page, intitulé par défaut dans `catalogues/dsfr/marque.mjs`. Les maquettes restent internes. L’accessibilité complète, toutes les variantes et les services métier ne sont pas validés. Les idées de l’étude qui dépassent les six étapes ne sont pas des décisions de diffusion.
