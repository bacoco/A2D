# Générer des illustrations et livrer une maquette autonome

Dans Réglages, choisissez la destination d'images et le modèle. Au démarrage, Shape lit `A2UI_IMAGES_BASE_URL`, `A2UI_IMAGES_MODEL` et, si nécessaire, `A2UI_IMAGES_API_KEY` dans `.env`. La destination choisie à l'écran vaut pour la session. Le moteur doit accepter le contrat `/images/generations` compatible OpenAI. Il peut répondre en base64 ou par une URL de fichier. Une clé de configuration est réservée à l'adresse initiale. Un service HTTP de réseau interne peut être utilisé sans clé.

En mode Édition, sélectionnez un emplacement d'illustration, puis **Générer une illustration**. Précisez la description, le format et le texte alternatif. Regardez l'aperçu, appliquez-le ou annulez. Une proposition périmée par une modification du projet doit être régénérée. L'image précédente est conservée jusqu'à la validation. Les images validées sont enregistrées par empreinte dans le dossier du projet.

Dans Pages, **Télécharger la maquette autonome (HTML)** produit un seul fichier à remettre au lecteur. Lancez au préalable `npm run build`. Le fichier contient l'instantané, le lecteur, les styles, les polices et les images. Il conserve les liens de navigation et le retour. Le lecteur peut commenter et télécharger ses remarques. Une autre exportation produit un nouvel instantané. Le lien de publication traditionnel reste disponible.

## Vérification du 18 décembre 2026

- Deux services d'images simulés sur des ports distincts ont fourni deux PNG différents, via base64 et URL. L'aperçu rejeté, l'échec HTTP, le format invalide et la proposition périmée ont laissé l'image précédente intacte. La clé de A n'a été transmise ni à B ni à l'URL de résultat.
- Les deux versions ont été déplacées et ouvertes dans Chromium via `file://`, atelier et services d'images arrêtés, GPU désactivé. Les empreintes des images sont distinctes et conformes aux versions, le parcours et le retour fonctionnent, aucune requête HTTP(S) ou WebSocket n'a été observée.
- Le lecteur autonome a également conservé une police locale, le thème sombre, une exception de rayon, une saisie et la possibilité de commenter. La publication par lien passe sa recette habituelle.
- La contre-expertise Opus 5.5 a identifié le traitement des projets sans identifiant d'espace et demandé de vérifier l'exposition des actions au modèle. Le premier cas est couvert par la correction et le test MCP. Le chat filtre les outils par liste d'autorisation et rejette les actions qui en sont absentes.

Rejouer les recettes après construction avec `node essais/atelier/images-autonome.mjs`, `node essais/atelier/export-autonome.mjs` et `node essais/atelier/export-interactif.mjs`. Les captures et sorties figurent dans [essais/autonome](../essais/autonome). La disponibilité et la qualité des générateurs réels, ainsi que l'ouverture sur un poste RIE, restent à constater sur les machines concernées ([#16](https://github.com/bacoco/Shape/issues/16)).
