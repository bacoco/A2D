---
name: atelier-a2dsfr
description: Concevoir et vérifier les commandes de la maquette et de la télécommande A2DSFR. Utiliser pour les menus, les variantes, les annotations et la dictée. Exclure la page DSFR générée.
---

# Commandes de l’atelier

Aider la personne à comprendre quelle action est possible, sur quel écran et avec quel résultat.

## Références de travail

Lire la [fiche Agentic de TypeUI dans Awesome Design Skills](https://github.com/bergside/awesome-design-skills/blob/f631a09b4fcc0166f2e2c1a8c81906ef680c57e8/skills/agentic/SKILL.md) pour les états et les interactions.
Utiliser aussi [Impeccable](https://github.com/pbakaus/impeccable) pour la hiérarchie et le mouvement et [Taste Skill](https://github.com/Leonxlnx/taste-skill) pour la composition.
Conserver les choix de l’atelier lorsque les recommandations graphiques divergent.
Ces références guident le développement. Ne pas les injecter dans les demandes de génération de pages DSFR.

## Règles locales

- Partir de la commande concernée dans `packages/editeur` et de ses styles dans `bureau.css` ou `telecommande.css`. Réutiliser les variables de couleur, de police et de rayon existantes. Espacer les commandes par multiples de 8 px.
- Dans un panneau vide, proposer la première action utile. Afficher un sélecteur uniquement quand il contient une destination réelle. Préciser si l’action copie ou génère.
- Pendant le traitement, montrer l’étape en cours et empêcher un second envoi. En cas d’échec, garder la saisie et indiquer comment réessayer.
- Préférer les contrôles HTML natifs avec nom accessible, focus visible et cible de 44 px au moins. Préserver le retour visuel en mouvement réduit.
- Limiter chaque style aux commandes concernées. Laisser le rendu de la page au catalogue DSFR.

## Vérification

Avec agent-browser, essayer une fenêtre étroite et une large, la souris et le clavier, un état vide, une réussite et une erreur. Inspecter le rendu et le résultat MCP. Pour les variantes, exécuter `node essais/atelier/14.mjs` après construction. Signaler les cas non vérifiés.
