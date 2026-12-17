# Rechercher et modifier un ensemble

Dans **Style → Lots**, choisissez tous les écrans, l’écran en cours ou la sélection avec ses descendants. Combinez le type, une partie du texte, le fond visible, l’arrondi, une propriété explicite du composant ou une variable du thème.

Exemple pour retrouver les boutons bleus du projet et garder la confirmation intacte.

1. Filtrez sur le type `Bouton` et le fond `#000091`. Lancez la recherche.
2. Repérez les écrans, identifiants, destinations et éventuels contenus partagés. Décochez chaque bouton de la confirmation.
3. Choisissez **Fond principal**, saisissez `#157347`, puis **Vérifier le lot**. La proposition montre les deux aspects, les exclusions et le passage éventuel au mode personnalisé. Rien n’est publié.
4. Cliquez sur **Appliquer tout le lot** ou **Écarter la proposition**. **Annuler le dernier lot** restaure en une fois les valeurs précédentes, y compris les exceptions locales.

## Ce que les filtres disent

- **Fond visible** utilise la couleur de fond calculée par Chromium au repos sur le contrôle ou le bloc du composant, à 1 440 px de largeur. Un bouton de groupe est mesuré séparément. `#000091` et `rgb(0, 0, 145)` concordent, `#000092` reste distinct. La comparaison porte sur des couleurs opaques sRGB à 8 bits. Elle ne reconstitue pas le pixel sous une transparence, une image ou un dégradé.
- **Variable** cherche une déclaration explicite comme `primary`, sans préfixe `--`. La réponse indique la source la plus proche dans l’arbre, la page ou le projet. Un composant peut hériter de cette règle sans l’utiliser. Le bleu du catalogue d’origine peut apparaître sans déclaration Shape.
- **Propriété** compare une valeur du composant, par exemple `priorite` et `secondaire`. Le filtre de texte examine les champs textuels simples, sans distinction de casse. Le remplacement change un champ entier. Il ne modifie ni les données liées, ni le HTML libre, ni les destinations.
- **Partage** signale toutes les copies. Le changement d’un texte commun exige la sélection de toutes ses occurrences. Le fond principal et le rayon ajoutent des exceptions locales aux éléments retenus en clair et en sombre. Les règles globales restent intactes. Le navigateur mesure les deux aspects avant accord et bloque un résultat non confirmé ou une retouche de fond ou d’arrondi hors sélection.

## Appels MCP

| Outil | Arguments d’exemple |
| --- | --- |
| `rechercher_elements` | `{"filtre":{"type":"Bouton","couleur":"#000091","aspect":"light"}}` |
| `proposer_lot` | `{"recherche":"…","exclure":[{"surfaceId":"confirmation","id":"action_0"}],"modification":{"couleur":"#157347"}}` |
| `appliquer_lot` ou `rejeter_lot` | `{"proposition":"…"}` |
| `lire_lot` | `{}` |
| `annuler_lot` | `{"proposition":"…"}` |

Réutilisez les identifiants retournés. Présentez les écarts et les exclusions et attendez l’accord avant application. Pour un texte, envoyez par exemple `{"champ":"libelle","valeur":"Poursuivre"}` dans `modification`. Pour un arrondi, envoyez `{"rayon":18}`. Le filtre `{"surfaceId":"suite","id":"groupe","type":"Bouton"}` limite la recherche à une branche. L’aspect explicite prime sur le thème. Sans précision, le mode automatique se mesure en clair.

Les recherches et propositions restent en mémoire dix minutes, dans la limite des seize dernières. En cas de dépassement des bornes de Shape (512 résultats ou 256 Kio), affinez les filtres. Un changement du projet, du thème ou d’un écran invalide l’accord et l’annulation du lot. Les versions des écrans et le contenu du projet sont vérifiés de nouveau après les mesures. La publication et la sauvegarde se font dans une même transaction. Une erreur empêche la diffusion des changements. Seul le dernier lot intact reste annulable, y compris après un redémarrage avec sauvegarde.

## Vérification

Les [tests Node](../essais/produit/lot.test.mjs) exercent le MCP, les conflits, les éléments partagés et une sauvegarde refusée. Le [parcours Chromium](../essais/atelier/lot.mjs) utilise de vrais composants rendus dans Shape. Le serveur est lancé en simulation, sans appel à Albert. Le navigateur de mesure exige une construction locale et Chrome ou Chromium avec bac à sable.

```sh
npm run build
node --test essais/produit/lot.test.mjs
PORT_ESSAI=15521 CHROME_PATH=/chemin/vers/chromium node essais/atelier/lot.mjs
PORT_ESSAI=15522 CHROME_PATH=/chemin/vers/chromium node essais/atelier/lot-conversation.mjs
```

Sorties [Node](../essais/produit/lot.txt) et [Chromium](../essais/atelier/lot.txt).

Le parcours [lot et conversation](../essais/atelier/lot-conversation.txt) valide un lot de style pendant que le chat attend son avis visuel. Le chat refuse alors de publier sa retouche, le lot reste annulable et une demande ordinaire aboutit après l’annulation. Le modèle est simulé, le serveur, le navigateur et les mutations MCP sont réels.

Shape est un projet non officiel. Le DSFR est réservé aux services de l’État. Le bloc-marque dépend du droit d’usage du service. Licence Ouverte 2.0.
