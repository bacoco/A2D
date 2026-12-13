# Plan vérifié d’A2DSFR

Le 13 décembre 2026. Les [vérifications](verifications.md) établissent les choix de bibliothèques et les limites observées. Les critères ci-dessous sont à démontrer par étape. Le [relais](reprise.md) indique ce qui a réellement tourné.

## Du message au rendu

Sur ordinateur, chaque fenêtre peut occuper son propre écran. Le navigateur parle à un serveur Node local. Le serveur du chatbot est client MCP. Le serveur MCP tient les surfaces en mémoire avec le cœur. Le moteur React reçoit les messages validés par flux SSE et renvoie actions et erreurs. Un client MCP extérieur peut piloter le même écran. Au retour d’une connexion, rejouer un instantané par surface.

| Dossier | Responsabilité |
| --- | --- |
| packages/coeur | État, validation, opérations et historique, sans DOM ni modèle |
| packages/rendu | MessageProcessor strict, A2uiSurface, repères par identifiant |
| packages/mcp | SDK 1.32.2, outils, ressources et diffusion |
| packages/chatbot | Conversation facultative et client MCP |
| catalogues/dsfr | Contrats, adaptateurs React, styles, exemples, planche et écrans types |
| essais | Scénarios, mesures et sorties brutes sans chemin personnel ni clé |

## Contrat et état

A2UI 1.0, identifiants stables sans tiret, root obligatoire. Le catalogue DSFR emploie provisoirement les noms français de la jonction. Chaque contrat Zod strict décrit usage, valeurs et règles de parenté. spec conserve les descriptions. toJson produit le document partagé. Les correspondances passent par metadata.extensions. Contrôler références et noms au chargement, imposer la racine attendue. Garder les contraintes de montage distinctes des règles tirées des fiches.

Le DSFR 1.14.2 de react-dsfr 1.36.2 fournit sa feuille entière et son script. Les parents lisent les propriétés résolues des enfants pour former colonnes, buttons et tabs. L’adaptateur fabrique les fonctions et traduit les valeurs. Libre signale le hors catalogue et limite le HTML nettoyé par DOMPurify. Projet non officiel réservé au cadre des services de l’État. Bloc-marque désactivé sans droit explicite.

Borner les entrées avant validation. Construire un état candidat, vérifier l’arbre et le soumettre à RendererState avant publication. Fusionner les retouches partielles côté cœur. Diffuser les définitions entières modifiées. Au retrait, détacher le sous-arbre et le purger de l’état de référence. Le rendu tolère les orphelins invisibles du protocole. Conserver les changements par version et comparer la cible aux identifiants réellement touchés.

## MCP et conversation

- lister_composants et decrire_composant donnent usages, contrats et exemples. lire_surface accepte un sous-arbre. valider ne publie rien.
- creer_surface accepte un écran complet, modifier_composants plusieurs définitions. deplacer_composant, retirer_composant et modifier_donnees agissent sans modèle. versions et annuler permettent le retour. capturer fournit un PNG avec repères facultatifs.
- Ressources a2ui:// pour catalogue, exemples, images et surfaces. Résultat de mutation avec texte et ressource application/a2ui+json, sans structuredContent. Un refus rend isError, code, chemin et identifiant quand disponibles. Aucun événement de mutation sur refus. Masquer au modèle a2ui_action, a2ui_error, a2ui_call_function et a2ui_function_response. Tester capabilities.extensions["org.a2ui/ui"].
- Albert refuse le prévol du navigateur. Seul Node lit ALBERT_API_KEY et appelle chat/completions. Adresse et modèle réglables, tool_choice auto, boucle bornée, erreurs renvoyées au modèle. Mode texte de repli via @a2ui/agent puis mêmes opérations. Aucune clé dans les réponses ou les journaux.
- Générer planche et deux écrans types depuis les exemples. Envoi d’images facultatif. Avec accès réel, comparer les mêmes demandes avec et sans images, validité initiale et après correction, respect de la cible et de la consigne, variété de trois propositions, recours à Libre et durée. Sans accès, tester uniquement le circuit simulé.

## Premier cycle et acceptation

Chaque étape donne lieu à une démonstration exécutée, une relecture indépendante, des corrections contrôlées et une poussée sur main. Installation par npm install --ignore-scripts --save-exact aux versions de la section 9 des vérifications. Navigateur uniquement par agent-browser.

1. Socle et cœur. Créer, relire, modifier, déplacer, retirer, changer les données puis annuler. Vérifier le refus atomique, les voisins et les références cassées.
2. Lot 1 et rendu. Montrer les 18 lignes de l’inventaire, la mise en page et Libre. Vérifier interactions, saisie voisine, style voisin intact malgré un style injecté dans Libre, planche, exemples et absence de noms ou classes du DSFR dans packages.
3. MCP. Exercer les outils et ressources avec un client du SDK, observer une modification dans le navigateur, puis une reconnexion. Distinguer cet essai de celui d’un hôte tiers.
4. Chatbot. Faire créer puis retoucher une surface depuis la conversation, avec correction d’une erreur et cas hors catalogue, contre un faux serveur compatible OpenAI. Réserver la sonde et les mesures sur Albert à un accès fourni.
5. Gestes. Utiliser, montrer, annoter. Sélection, barre et propriétés tirées du catalogue, structure, édition sur place, déplacement à la souris et au clavier, repères, bilan et annulation. En mode local, envoyer et demander uniquement le composant visé. Montrer tout écart de périmètre et tester son annulation séparée en gardant la retouche voulue.
6. Catalogue complet. Couvrir les lots 2 à 4 et repérer les bêtas de l’[inventaire](../catalogues/dsfr/README.md). Vérifier la composition, le rendu et les interactions, dont la modale. Documenter les limites de version et de droits.

Pas de publication de paquets ni de déploiement dans ces étapes. Les questions de l’[étude](etude.md) restent ouvertes sauf décision explicite.

## Deuxième cycle · atelier piloté par MCP

Cible à démontrer. Un serveur local détient les écrans, sélections, annotations,
prises et propositions. Les clients partagent les mêmes outils, ressources et
versions. Le flux sert à actualiser les vues. Les fenêtres restent indépendantes.
Les traitements audio et le modèle restent facultatifs côté serveur.
Le navigateur ne reçoit aucune clé. Chaque ligne exige une démonstration,
une relecture par un agent neuf et une vérification des corrections avant envoi sur main.

| Étape | Critère observable |
| --- | --- |
| 1. MCP autonome | Démarrer sans chatbot ni clé, découvrir les outils et créer puis relire avec le SDK MCP sur HTTP. |
| 2. Conversation | Lire catalogue, images, versions et état et écrire exclusivement par MCP. |
| 3. Éditeur | Modifier un écran avec le chatbot arrêté. |
| 4. Fenêtres | Ouvrir séparément conversation, écran et télécommande. Déplacer, agrandir, fermer et retrouver les écrans synchronisés, y compris sur plusieurs moniteurs. |
| 5. Ciblage | Cliquer un élément interne, retrouver son propriétaire et son chemin, sélectionner plusieurs cibles et remonter au parent. |
| 6. Gestes | Déplacer avec aperçu du point de dépôt, au clavier ou à la souris. Valider par MCP et préserver les voisins. |
| 7. Annotations | Entourer, dessiner, pointer, commenter, retrouver les repères numérotés et discuter. |
| 8. Partage | Relire sélections et annotations versionnées depuis un autre client, même après fermeture de la conversation. |
| 9. Transcription | Mesurer sur un son connu les segments et les temps réellement renvoyés par Albert. Distinguer simulation et essai réel. |
| 10. Télécommande | Le centre du micro pulse pendant la prise. La vague indique le niveau sonore. Garder la durée en interne. Permettre l’arrêt avec envoi ou l’abandon. Garder la prise au changement de fenêtre et pendant les silences. Aucune réponse sonore. |
| 11. Chronologie | Conserver le fichier pendant le traitement. Recaler sur une horloge commune positions, survols, clics, sélection, dessins, déplacements, défilement, zoom, écran et version. Limiter la collecte à la surface. |
| 12. Interprétation | Relier côté serveur les mots aux événements et aux cibles. Relâcher en mode Maintenir ou arrêter en mode Continu envoie la commande. Appliquer le lot valide et clair en une seule version. Demander une précision avant tout changement en cas de doute. L’aperçu facultatif par extraits reste sans effet sur la page. |
| 13. Propositions | Annuler une retouche vocale isolée. Pour une proposition manuelle, prévisualiser les écarts, accepter ensemble ou séparément, rejeter, refuser une version périmée et annuler une modification isolée. |
| 14. Comparaison | Afficher plusieurs variantes et reprendre un sous-arbre sans collision. |
| 15. Persistance | Redémarrer, relire les versions, retrouver les annotations et annuler. Exclure les données privées du dépôt. |
| 16. Parité | Rejouer le parcours avec le chatbot puis séparément avec Codex et Claude Code, chatbot fermé. Comparer les états et le rendu. |

Scénario final. Lancer une prise, désigner deux éléments en disant « ça » à deux
moments différents, entourer une zone puis indiquer une destination. Arrêter,
contrôler les associations temporelles et les propositions, appliquer puis annuler
une seule retouche. Un autre client doit pouvoir reprendre la même chronologie.
Si un segment contient plusieurs cibles, tester la transcription par extraits
calés sur les gestes et laisser confirmer les associations incertaines.
Une réponse du serveur seule ne démontre ni la précision temporelle ni le rendu.
