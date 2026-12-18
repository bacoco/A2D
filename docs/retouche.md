# Retoucher un bouton avec l’accord de la personne

[Question et protocole de l’essai #8](https://github.com/bacoco/Shape/issues/8) · 16 décembre 2026

**Décision** — Garder les outils Shape. L’adaptateur reste dans les essais. Sur la dernière série, le modèle a produit 3 aperçus valides sur 3 avec Shape et 2 sur 3 avec la façade. Shape demande une seule commande au modèle. Ce petit échantillon ne permet pas de prédire le délai d’un autre projet.

## Essayer

Dans Ink Club, en mode duo, ouvrir Édition sur l’accueil et sélectionner « Choose a session ». Dans Chat, saisir « Renomme-le “Choisir un atelier” et arrondis-le à 18 px », puis choisir **Prévisualiser** près de la sélection. La commande apparaît pour un seul bouton simple. Un modèle avec vision est nécessaire. Seuls le libellé et l’arrondi de 0 à 48 px sont pris en charge dans ce parcours.

Le chat et la dictée reconnaissent aussi des formulations comme « Renomme-le “Choisir un atelier”. Montre-moi un aperçu avant de l’appliquer. » La reconnaissance par mots-clés reste partielle. Pour obtenir une décision humaine indépendamment du vocabulaire, utiliser **Prévisualiser**. Un envoi ordinaire peut modifier la maquette directement.

La commande transmet au serveur le mode aperçu, la cible et les révisions affichées. Si la sélection a changé ou si le rendu est refusé, la voie directe reste fermée. Le chat conserve la demande saisie. Appuyer sur Entrée pour relancer l’aperçu, y compris après correction du brouillon ou rechargement si le stockage local est disponible. Effacer entièrement le brouillon pour repartir sur une nouvelle demande.

La télécommande présente deux captures réelles du bouton et sa destination. Rejeter conserve la page. Appliquer publie ensemble le texte et l’arrondi. Le bouton ouvre toujours Sessions. Annuler la retouche du bouton restaure sa valeur et son style antérieurs, même après réouverture et modification d’un autre composant. Une modification ultérieure du même bouton peut empêcher cette annulation.

| Avant, sur [33a57e4](https://github.com/bacoco/Shape/commit/33a57e4384ee12c416a3bb4eca54b1d1c6c978dd) | Avec la proposition | Si la sélection change |
|---|---|---|
| ![Édition du bouton](../essais/retouche/avant-commande.png) | ![Deux rendus et décision](../essais/retouche/decision.png) | ![Validation bloquée](../essais/retouche/perime.png) |

[Page avant](../essais/retouche/avant.png) · [Après à 390 px](../essais/retouche/focus-390.png) · [Après à 1440 px](../essais/retouche/focus-1440.png)

Le [témoin initial](../essais/retouche/temoin.jsonl) part de la page en version 1. Après sélection, retoucher change immédiatement son libellé en version 2. Il faut ensuite modifier_theme pour demander 18 px et passer le thème en révision 1. Ces deux opérations ne proposent aucune décision commune. Le [rejeu avec décision](../essais/retouche/navigateur.txt) fixe aussi le rayon à 18 px pour être reproductible. Les essais Albert ci-dessous laissent le modèle choisir le rayon.

## Contrôle de la conversation · 17 décembre 2026

| Dans Chat, la commande suit la sélection | Les deux rendus avant la décision |
|---|---|
| ![Prévisualiser à côté du bouton sélectionné](../essais/retouche/apercu-bouton.png) | ![Choisir un atelier, aperçu du bouton et destination Sessions](../essais/retouche/apercu-dialogue.png) |

Captures de la télécommande réelle sur Ink Club avec un fournisseur simulé. Le serveur de test utilisait Playwright pour les captures de boutons, le démon agent-browser ne pouvant pas ouvrir son socket dans cet environnement.

Sur la base `be4bb69`, les 9 tests de retouche passaient. Deux demandes du test supplémentaire modifiaient le libellé immédiatement avec un modèle simulé qui tente d’écrire dès qu’il en a le moyen. Le mot « bouton » manquait dans la première. La seconde disait « sans rien changer pour le moment ». Le [test de conversation](../essais/produit/retouche.test.mjs) couvre ces deux cas, la commande explicite, les refus et un témoin en modification directe. [Résultats et conditions du rejeu](../essais/retouche/verification-apercu.txt).

Ces tests portent sur le routage, la sélection et la décision. Les mesures historiques ci-dessous appellent directement la fonction d’aperçu. Elles ne mesurent ni le routage par le chat ni l’application OpenPaper en fonctionnement.

## Ce qui a été mesuré

Les deux voies reçoivent la même consigne, le même exemple, le guide intégral, les deux planches du catalogue et une capture du bouton. Le banc lit la sélection pour l’agent. La durée inclut la lecture, les captures, l’inférence et le contrôle de l’aperçu. Elle s’arrête avant la décision humaine. Le banc applique puis annule chaque résultat conforme.

### Dernière série, avec le code livré

[Sortie brute des six appels à Albert](../essais/retouche/controle.jsonl). Le libellé de la capture dans le contexte du modèle est devenu « Élément sélectionné, avant modification » pour rester indépendant du catalogue.

- Shape a pris 15,237 s, 5,528 s et 4,794 s. Médiane de 5,528 s. Trois réussites.
- La façade a rejeté un lot après 9,491 s. Le schéma a refusé les arguments avant toute proposition. La trace ne permet pas d’identifier le champ fautif. Les deux réussites ont pris 8,603 s et 6,694 s.
- Les cinq applications ont préservé les six liens et les autres éléments. Aucune intervention manuelle. Le premier essai a coïncidé avec les tests sur la machine. L’effet éventuel de cette charge est inconnu.

### Série précédente, avec la légende initiale

| Voie | Trois durées en secondes | Médiane | Appels demandés par Albert par essai | Résultats conformes |
|---|---|---|---|---|
| Shape | 7,520 · 5,681 · 9,839 | 7,520 s | 1 | 3/3 |
| Façade Paper | 12,131 · 10,366 · 12,770 | 12,131 s | 2 | 3/3 |

[Traces anonymisées](../essais/retouche/albert.jsonl) avec albert/openweight-medium. Chaque essai a utilisé cinq appels MCP pendant la préparation et un tour du modèle. Aucune intervention manuelle, aucune erreur de cible dans les arbres et aucun des six liens perdu. Le contrôle visuel des trois autres arrondis est effectué séparément dans le navigateur. Les rayons sont les valeurs calculées par le navigateur en CSS. L’arrondi visible peut être limité par la hauteur du bouton.

[Premier essai exploratoire](../essais/retouche/pilote.jsonl) avec une consigne ambiguë sur la non-application des changements. La façade a échoué trois fois avant la proposition, avec une erreur non détaillée. Un appel de diagnostic a renvoyé du texte sans outil. Les deux voies précisent désormais que les outils agissent sur un brouillon et relancent une fois en l’absence d’appel. Les mesures du tableau portent sur la série complète avec cette consigne.

## Corriger un brouillon après un refus

Sur Ink Club, sélectionner le bouton de l’accueil, cliquer sur **Prévisualiser** et simuler un refus de la demande « Renomme-le “Un atelie” ». Corriger le libellé dans la saisie et appuyer sur Entrée. La relance envoie un aperçu de la même sélection. Effacer entièrement la saisie remet le prochain envoi en mode ordinaire.

| Avant · `0c5ea98` | Après la correction |
| --- | --- |
| ![La relance corrigée emprunte la voie d’écriture directe dans la simulation](../essais/retouche/brouillon-refuse-avant.png) | ![La relance corrigée reste une proposition dans la simulation](../essais/retouche/brouillon-refuse-apres.png) |

Réponses HTTP simulées. Les captures agent-browser montrent la télécommande à 960 × 900. Le [relevé de vérification](../essais/retouche/verification-apercu.txt) couvre aussi le parcours serveur et les formulations ordinaires.

## Correspondance avec Paper

Le [banc](../essais/atelier/paper-adaptateur.mjs) traduit cinq opérations inspirées des [lectures](https://github.com/arshit09/OpenPaper/blob/e67942199c314871a0f75d7e979b5bbcc73c5013/packages/server/src/tools/read-tools.ts#L134-L260) et [écritures](https://github.com/arshit09/OpenPaper/blob/e67942199c314871a0f75d7e979b5bbcc73c5013/packages/server/src/tools/write-tools.ts#L213-L300) d’OpenPaper. Les trois lectures sont pilotées par le banc. Seules les écritures sont choisies par le modèle. La compatibilité avec un client Paper complet et sa capacité à découvrir les outils restent inconnues.

| Opération | Entrée | Sortie Shape | Refus et limite |
|---|---|---|---|
| `get_selection` | aucune | `lire_selection` donne un identifiant temporaire et le libellé | Une sélection multiple ou sans bouton simple est refusée. Aucun arbre libre. |
| `get_computed_styles` | `nodeIds` avec une cible | `borderRadius` calculé par le navigateur | Cible inconnue ou multiple refusée. Seul l’arrondi est lu. |
| `get_screenshot` | `nodeId`, échelle 1 | PNG du bouton en base64, extrait de la même lecture | Animation et changement d’échelle refusés. |
| `set_text_content` | une entrée `nodeId`, `textContent` | libellé dans la proposition commune | Texte simple de 1 à 120 caractères. Cible étrangère ou doublon refusé. |
| `update_styles` | une entrée `nodeIds`, `styles.borderRadius` | rayon proposé, puis mesuré après rendu | Entier de 0 à 48 px. Propriété supplémentaire ou autre unité refusée pour tout le lot. |

Seul proposer_retouche reçoit le lot traduit. La décision et l’annulation sont des commandes locales de la télécommande. Le contrôle porte sur le projet, la navigation, la page, sa version, le contexte, le thème, le composant et sa destination. Une seule décision peut attendre à la fois sur le serveur partagé. Une lecture expire au bout de dix minutes. Le brouillon disparaît au redémarrage. Seule la dernière retouche acceptée peut être annulée par cette commande.

[Doop](https://github.com/doop-design/doop/blob/3e80b7fd6e2367561409a404aef5dbc33e3df7a9/server/mcp/tools/pages.ts#L76-L116) vérifie les destinations des pages. Ici, le banc vérifie aussi la correspondance exacte des six triplets source, élément et destination avec lire_parcours. Il refuse un doublon, une disparition ou une page inconnue et indique la liaison fautive. Il clique ensuite dans le navigateur. Le code de Doop (AGPL-3.0) et celui d’OpenPaper (MIT) ne sont pas intégrés.

## Rejouer

Node 24.24.0, npm 11.21.3, Chrome 136.0.7103.92, Playwright Core 1.66.0 et Agent Browser 0.28.0 sur Linux. Installer les dépendances et préparer le navigateur selon [le guide de lancement](lancement.md). Les essais lancent des serveurs éphémères sur la boucle locale. Laisser libres les ports 15342 et 15341.

```sh
npm run -s types
npm test
npm run -s build
node essais/atelier/apercu-chat.mjs
node essais/atelier/apercu-decision.mjs
node essais/atelier/retouche-navigateur.mjs
```

Exécuter les essais un à un. Les deux premiers utilisent le port 5291, modifiable via `PORT_ESSAI`. Le premier vérifie les demandes envoyées par la télécommande avec des réponses de conversation simulées, y compris la relance d’un brouillon après rechargement. Le deuxième simule le fournisseur sur la boucle locale et passe par le véritable serveur de conversation jusqu’au rejet, à l’application puis à l’annulation.

Le troisième fonctionne sans appel au modèle. CHROME_PATH permet d’indiquer Chrome. Les captures vont dans essais/retouche-local/. Le test vérifie Tab puis Entrée, le texte visible, la navigation au clic à deux largeurs, le refus, la persistance et l’annulation. Le test déterministe injecte aussi une destination inexistante et des changements concurrents.

Pour les six mesures avec le modèle réel, configurer la vision et la connexion dans un fichier privé extérieur au dépôt, puis exécuter séparément la commande suivante.

```sh
node --env-file=/chemin/prive/shape.env essais/atelier/retouche-modele.mjs
```

## Rejeu après intégration · 18 décembre 2026

La révision `4d3ba4f65f88c5ae89303b39157f39601e3e5b3f` intègre les PR #9 à #14. Le P0 de l’issue #8 est livré. La prévisualisation et la décision native ont passé un nouveau parcours navigateur avec un fournisseur simulé. Le contrôle de réouverture attend le rendu de la bonne page, son texte et son style au même instant, y compris après navigation au clavier. Une première exécution lisait parfois un bouton détaché pendant un remontage de la page.

```sh
node essais/atelier/apercu-decision.mjs
node essais/atelier/retouche-navigateur.mjs
```

[Décision, rejet, application et annulation](../essais/retouche/rejeu-decision.txt) · [Six liens, deux largeurs, réouverture et annulation ciblée](../essais/retouche/rejeu-portable.txt).

Les cinq expériences issues de la comparaison avec OpenPaper sont intégrées sous les PR #10 à #14. Shape conserve ses composants et son graphe de navigation. L’inspection et la correction d’une application locale restent limitées au HTML statique dans la première version. Les résultats concernent les outils natifs de Shape et des clients scriptés. La compatibilité avec un client Paper complet ou Doop et les mesures sur un poste cible restent des sujets d’expérience séparés.
