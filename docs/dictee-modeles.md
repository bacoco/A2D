# Déployer et vérifier la dictée

Copier [`.env.example`](../.env.example) en `.env` dans le clone de chaque installation. Les adresses, modèles, clés et le format de transcription se règlent dans ce fichier ou dans l’environnement du service. Le fichier est ignoré par Git. Une variable déjà définie par le service est prioritaire.

Avec un serveur de modèles compatible OpenAI, renseigner `A2UI_TRANSCRIPTION_BASE_URL`, `A2UI_TRANSCRIPTION_MODEL` et, si nécessaire, `A2UI_TRANSCRIPTION_API_KEY`. Utiliser une URL HTTPS à distance ou une adresse HTTP de bouclage sur la machine qui sert le modèle. Le format `diarized_json` reste celui d’Albert par défaut. Choisir `verbose_json` si le serveur fournit ses segments horodatés sous ce format. Les temps des segments sont exprimés en secondes dans la réponse du service et en millisecondes dans Shape.

Le choix dépend des modèles réellement accessibles dans l’installation, qu’elle tourne sur IAGEN, Sparky ou une autre machine. Le menu de la télécommande vérifie le contrat audio avant de proposer un modèle. Il réessaie les refus lorsqu’il est rouvert et conserve les validations pendant dix secondes. Une configuration conservée dans un atelier existant peut contenir le dernier modèle choisi dans ce menu.

## Recette du 18 décembre 2026

La configuration IAGEN testée annonce `albert/openweight-audio` comme seul modèle de transcription. [La sonde réelle](../essais/dictee/sonde-reelle.txt) confirme son format. La prise de recette est un [WAV synthétique français](../essais/dictee/deux-cibles.wav) de 5 778 ms, produit par eSpeak NG. Elle contient « Mets le bouton en bleu » et « Change le texte du bouton en Envoyer » avec des gestes à 700 et 3 500 ms. Les requêtes réelles passent par `/outil` et `/llm` avec `albert/openweight-audio` et `albert/openweight-medium`.

Les deux gestes ont été associés aux deux bons boutons. Le transcripteur a écrit « envoyé » pour « Envoyer ». La précision écrite donnée à l’interprète avant application a rétabli l’infinitif demandé. L’application a modifié uniquement le fond du premier bouton et le libellé du second. L’annulation a restauré exactement la maquette initiale. [Sortie brute Albert](../essais/dictee/parcours-albert.txt)

```sh
node essais/atelier/dictee-modeles.mjs
```

La même source a aussi été injectée dans le micro du navigateur de recette. `MediaRecorder` a enregistré de l’audio WebM, et les clics ont été envoyés aux deux boutons visibles pendant la prise. Les cibles et le changement de couleur ont été retrouvés, ainsi que l’état initial après annulation. Le libellé vocal était « envoyé » lors de la recette finale du navigateur. L’infinitif exact reste à préciser comme dans l’essai de relecture. [Capture avant](../essais/dictee/dictee-page-avant.png), [après](../essais/dictee/dictee-page-apres.png), [télécommande](../essais/dictee/dictee-navigateur.png) et [sortie brute](../essais/dictee/navigateur-albert.txt).

```sh
npm run build
node essais/atelier/dictee-navigateur.mjs
```

Le test ci-dessous est à lancer dans un clone de recette sans `.env`. Il démarre des services de modèles simulés, crée un `.env` de test et construit Shape sous un préfixe. Il vérifie notamment un serveur audio `verbose_json` sans clé, le refus d’un modèle incompatible et les réglages de l’export. [Avant](../essais/dictee/menu-avant.png) et [après](../essais/dictee/menu-apres.png), [sorties](../essais/dictee/env-avant.txt) et [résultats](../essais/dictee/env-apres.txt). La révision avant est `b3b1b46c2da7533df6532affebea2d800badfed1`.

```sh
node essais/atelier/deploiement-env.mjs
```

Pour reproduire la comparaison avant modification, fournir dans `SHAPE_AVANT` le chemin d’un worktree construit à la révision initiale. Les services de recette audio sont simulés dans cet essai de déploiement. La connexion réelle depuis Sparky, la prise sur un micro physique et une autocorrection orale complète restent à vérifier.
