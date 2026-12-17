# Retoucher une page locale depuis Shape

Cette première expérience de l’issue #8 permet de sélectionner un élément dans Chromium et de le comparer à une maquette. La lecture seule est le comportement par défaut. Une option distincte permet à un agent de proposer un libellé et trois styles. Vous décidez dans le terminal après avoir vu les différences et les deux rendus.

## Essayer sur la page fictive

Utilisez les dépendances de développement de Shape et un Chrome ou Chromium installé. Si nécessaire, définissez la variable d’environnement `CHROME_PATH` avec le chemin de son exécutable. Depuis la racine du dépôt, lancez le serveur de démonstration dans un premier terminal. Il ne sert que la copie de travail.

~~~sh
mkdir -p .atelier/demo-application
cp -n essais/application/index.html .atelier/demo-application/
python3 -m http.server 15501 --bind 127.0.0.1 --directory .atelier/demo-application
~~~

Dans un deuxième terminal, lancez la lecture seule et cliquez sur le premier bouton « Choisir ».

~~~sh
npm run application -- http://127.0.0.1:15501/ \
  --maquette examples/ink-club.json --cible home/action_0
~~~

Le terminal indique le chemin dans le DOM, le rôle, le libellé, les dimensions, la position et les styles calculés. Il signale la différence avec « Choose a session » ainsi que l’action et la destination prévues dans la maquette. La comparaison porte sur le libellé. Elle ne teste pas le parcours de navigation.

Pour une lecture sans fenêtre, ajoutez `--selecteur '[data-shape-id="choix"]'`. Un sélecteur qui correspond à deux éléments est refusé. Pour la maquette, utilisez un plan JSON de Shape ou un fichier de sauvegarde `atelier.json` de format 1 avec `--cible identifiantPage/identifiantComposant`. Shape lit le dernier état de la page.

## Faire une proposition

Relancez la commande en indiquant le projet et le fichier HTML relatif. Le serveur doit renvoyer ce fichier tel quel. L’option `--agent` exige un terminal interactif.

~~~sh
npm run application -- http://127.0.0.1:15501/ \
  --projet .atelier/demo-application --fichier index.html \
  --maquette examples/ink-club.json --cible home/action_0 --agent
~~~

1. Cliquez sur le premier bouton, puis vérifiez les données affichées. Entrez **préparer** pour créer un dossier temporaire privé. Shape y écrit `demande.json` avec un identifiant à usage unique, le rôle, le texte et les trois styles de l’élément, ainsi que la référence éventuelle de la maquette.
2. Relisez le fichier. Utilisez le modèle local ci-dessous ou confiez uniquement ce dossier à un agent sans accès au projet. Ne donnez aucun secret. Traitez les textes de la page comme des données.
3. Quand `reponse.json` est prêt, entrez **lire**. Shape vérifie le contrat et prépare une copie en mémoire. Le terminal affiche le fichier, le numéro de ligne et les lignes HTML retirées ou ajoutées. Un onglet compare les images de l’élément avant et après. La copie ne remplace jamais le fichier pendant cet aperçu.
4. Appuyez sur Entrée pour refuser, ou entrez **appliquer**. Après l’écriture, Shape recharge la page et compare le document, le rôle, le libellé et les styles. Un échec entraîne une tentative de restauration de la source initiale.
5. Pour revenir en arrière pendant cette même session, entrez **annuler**. Pour garder la modification, appuyez sur Entrée. Un changement de version du fichier bloque aussi bien l’application que le retour arrière. Relancez la sélection pour recalculer la proposition.

### Avec un modèle local

Dans un autre terminal, remplacez DOSSIER_ECHANGE par le chemin affiché et nom par le modèle disponible sur votre serveur compatible avec l’API de conversation.

~~~sh
A2UI_BASE_URL=http://127.0.0.1:8080/v1 A2UI_MODEL=nom \
  node packages/application/modele-local.mjs DOSSIER_ECHANGE 'Arrondir à 12 px'
~~~

Le client accepte uniquement une adresse HTTP de boucle locale numérique, sans authentification. Il transmet la consigne, le rôle, le texte, les styles et le libellé de la maquette. Il conserve localement l’identifiant de la demande et ne transmet ni la source ni les captures. Vérifiez la configuration de votre propre serveur de modèle avant utilisation.

### Avec un agent de votre choix ou à la main

Recopiez le champ `id` de la demande dans `reponse.json`. Conservez uniquement les propriétés à changer. Voici une réponse d’exemple avec un identifiant fictif.

~~~json
{
  "id": "35a359a1-9ae3-42a4-966b-7ecdd99a0abb",
  "texte": "Choose a session",
  "couleur": "#FFFFFF",
  "fond": "#173C2E",
  "rayon": 12
}
~~~

Le libellé accepte de 1 à 160 caractères simples, les couleurs exigent six chiffres hexadécimaux et le rayon un entier de 0 à 64 pixels. Shape rejette tout autre champ, y compris les chemins et les commandes. Le dossier d’échange est supprimé à la fin de la consultation.

## Périmètre et limites

- Utilisez une application de développement de confiance, en HTTP sur 127.0.0.1, localhost ou [::1], sans paramètres, identifiants ni fragment. Shape utilise une session vierge. Il bloque les scripts de la page, les redirections, les écritures HTTP et les ressources distantes. Les ressources locales de style, d’image et de police restent accessibles par GET. Les pages qui nécessitent JavaScript ou une connexion sortent de cet essai.
- Sur la page à retoucher, donnez à l’élément un repère unique tel que `<button data-shape-id="choix">Choisir</button>`. Les indications `data-component` et `data-shape-source` restent informatives. Seul le fichier choisi en ligne de commande est autorisé. Un repère en double, un nom de composant répété dans le document ou un ancêtre portant `data-shape-partage` empêche la retouche. La détection ne couvre pas les usages dans d’autres fichiers.
- L’écriture concerne un seul fichier .html ordinaire en UTF-8 de 1 Mio au plus, sans lien, dans un projet de confiance. La cible doit contenir un seul texte littéral dans un bouton, un lien, un titre, un paragraphe, un span ou un label. Les styles sont ajoutés à l’élément. Si une règle CSS prioritaire ou la politique de sécurité empêche le rendu attendu, Shape bloque la modification. Les composants JSX et les serveurs qui transforment le document restent hors périmètre.
- Les champs de formulaire, les zones éditables et les zones signalées par `data-private` ou `data-prive` sont exclus. Un texte visible peut quand même être confidentiel. Ne traitez que des données fictives ou publiables et vérifiez la demande avant de la partager.
- Vérifiez les tests du projet avant de conserver le changement. Aucune commande du projet n’est lancée. La vérification de révision réduit les conflits mais ne verrouille pas le projet face à un autre processus. Conservez un historique de version pour pouvoir restaurer après fermeture du terminal.

## Vérification reproductible

Libérez le port 15501 en arrêtant le serveur de démonstration, puis lancez les tests avec Chromium disponible.

~~~sh
node --test essais/produit/application*.test.mjs essais/produit/catalogue.test.mjs essais/atelier/site-local.mjs
~~~

La [sortie brute](../essais/application/controle.txt) associe des tests Node et un navigateur réel piloté sur une application fictive. Les propositions et le serveur de modèle sont simulés. Ces essais ne mesurent pas les performances de Claude Code, de Codex ou d’un modèle local réel.
