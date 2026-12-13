# Reprise du projet

État au 13 décembre 2026. À mettre à jour à chaque passage de relais.

## Où on en est

- Le dépôt existe. Il contient **le cadre du projet, sans code** : README, licence, étude, plan, consignes pour les agents, plan du premier essai.
- **Rien n'a été installé ni exécuté.** Les API d'A2UI, de `react-dsfr`, du SDK MCP et d'Albert sont connues par leur documentation seulement.
- Tout ce contenu est dans la demande de fusion nº 1 (branche `squelette-initial`). Tant qu'elle n'est pas fusionnée, `main` ne contient qu'un README de deux lignes.

## Ce qui attend le propriétaire

1. Relire et fusionner la demande de fusion nº 1.
2. Passer le dépôt en public (réglages du dépôt, ou `gh repo edit bacoco/A2DSFR --visibility public --accept-visibility-change-consequences`).
3. Fournir un accès à Albert pour l'essai (variable d'environnement, hors dépôt).
4. Trancher les questions ouvertes de [`etude.md`](etude.md), section 7.

## Prochaine action

L'étape 0 de [`plan.md`](plan.md) : quatre chantiers de vérification menés en parallèle, puis un plan corrigé, relu, et soumis au propriétaire avant tout code.

## Consigne de reprise pour un nouvel agent

À coller telle quelle dans une nouvelle session :

```text
Tu reprends le projet A2DSFR, dépôt GitHub bacoco/A2DSFR.

1. Attache et clone le dépôt bacoco/A2DSFR, avec le droit de pousser. Si la demande de fusion nº 1 n'est pas encore fusionnée, pars de sa branche « squelette-initial » ; sinon pars de « main ».

2. Lis, dans cet ordre : AGENTS.md, docs/reprise.md, docs/etude.md, docs/plan.md, docs/essai-0a.md, catalogues/dsfr/README.md. Suis les consignes d'AGENTS.md.

3. Ta mission : programmer entièrement A2DSFR. C'est un serveur MCP qui encapsule A2UI avec le design du DSFR, un moteur de rendu, et un chatbot branché sur Albert qui génère et retouche des interfaces et des maquettes en parlant. Le design doit être interchangeable : le DSFR est le premier module, d'autres suivront sans toucher au reste. On ne réinvente rien de ce qu'A2UI, react-dsfr et le SDK MCP fournissent déjà.

4. Commence par l'étape 0 du plan. Lance quatre sous-agents en parallèle, un par chantier (rendu, agent et MCP, DSFR, Albert), chacun dans son propre dossier de travail. Ils installent les paquets avec --ignore-scripts et tranchent les questions du plan par l'exécution, pas par la lecture. Rassemble leurs résultats dans docs/verifications.md en indiquant le niveau de preuve de chaque fait.

5. Corrige ensuite docs/plan.md pour en faire le plan global d'implémentation vérifié : architecture, organisation du dépôt, contrat du module de design, outils du serveur MCP, chatbot, place des images de design (à garder seulement si elles aident Albert), étapes et critères d'acceptation. Fais relire ce plan par un sous-agent neuf, qui n'a pas vu ton travail, et corrige ce qu'il trouve.

6. Montre-moi le plan et attends mon accord avant d'écrire le code.

7. Après mon accord, implémente étape par étape avec des sous-agents : une branche et une demande de fusion par étape, chacune avec une démonstration réellement exécutée et son niveau de preuve. Fais relire chaque étape par un sous-agent neuf avant de me la présenter.

8. Albert : pour tout essai réel, demande-moi comment tu y accèdes. La clé reste dans une variable d'environnement ; ne l'écris jamais dans le dépôt, un journal, une issue ou une demande de fusion. Sans accès, prépare les scripts et dis clairement que l'essai n'a pas tourné.

9. Ne fusionne rien et ne change aucun réglage du dépôt sans que je te le demande. Écris en français, simplement. À la fin de chaque session, mets à jour docs/reprise.md.
```

## D'où vient ce projet

D'une étude menée pour Intention, dépôt privé du propriétaire. Les idées propres à Intention (branchement dans son studio, pages existantes, paquet livré) sont dans les issues 449, 450 et 451 de ce dépôt privé. Tout ce qui concerne A2DSFR lui-même est ici.
