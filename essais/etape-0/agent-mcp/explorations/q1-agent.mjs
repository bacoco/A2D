// Q1 — Que fournit @a2ui/agent 0.4.0 ? (aucun modèle appelé ; les « réponses de modèle » sont écrites à la main)
import {fileURLToPath} from 'node:url';
import {writeFileSync} from 'node:fs';
import * as agent from '@a2ui/agent';
import {
  A2uiGenerator, CatalogConfig, DirectJsonFormatFactory, ExpressFormatFactory,
  ExpressCompiler, readRendererCapabilities, validatePayload,
} from '@a2ui/agent';

// Le fichier du catalogue est dans le paquet, mais hors de ses « exports » : on passe par le chemin.
const cheminCatalogue = fileURLToPath(new URL('v1_0/schemas/catalogs/basic/catalog.json', import.meta.resolve('@a2ui/web_core')));
const titre = t => console.log(`\n===== ${t} =====`);

titre('Exports du paquet');
console.log(Object.keys(agent).sort().join(', '));

titre('Chargement du catalogue de base v1.0');
const config = CatalogConfig.fromPath(cheminCatalogue);
const catalogue = config.catalog;
console.log('id =', catalogue.id, '| protocolVersion =', catalogue.protocolVersion,
  '| composants =', catalogue.components.size, '| fonctions =', catalogue.functions.size);

titre('Capacités du moteur de rendu (métadonnée de transport)');
const capacites = readRendererCapabilities(
  {a2uiRendererCapabilities: {'1.0': {supportedCatalogIds: [catalogue.id]}}});
console.log(JSON.stringify(capacites));

titre('Consignes générées — format Express (défaut du paquet)');
const generateur = new A2uiGenerator([config]);
const express = generateur.createProcessor(capacites);
writeFileSync('sorties/q1-consignes-express.txt', express.promptSnippet);
console.log(`longueur : ${express.promptSnippet.length} caractères → sorties/q1-consignes-express.txt`);
console.log(express.promptSnippet.slice(0, 1500), '\n[…]');

titre('Consignes générées — format JSON direct');
const json = generateur.createProcessor(capacites, new DirectJsonFormatFactory());
writeFileSync('sorties/q1-consignes-json-direct.txt', json.promptSnippet);
console.log(`longueur : ${json.promptSnippet.length} caractères → sorties/q1-consignes-json-direct.txt`);
console.log(json.promptSnippet.slice(0, 1500), '\n[…]');

titre('Analyse d’une réponse SIMULÉE en JSON direct (écrite à la main, pas un modèle)');
const messages = [
  {version: '1.0', createSurface: {surfaceId: 's1', catalogId: catalogue.id}},
  {version: '1.0', updateComponents: {surfaceId: 's1', components: [
    {id: 'root', component: 'Column', children: ['titre', 'bouton']},
    {id: 'titre', component: 'Text', text: 'Bonjour'},
    {id: 'bouton', component: 'Button', child: 'libelle', action: {event: {name: 'valider'}}},
    {id: 'libelle', component: 'Text', text: 'Valider'},
  ]}},
];
const essaie = (nom, f) => {
  try { const r = f(); console.log(`[${nom}] OK`, JSON.stringify(r, null, 1)); return r; }
  catch (e) {
    console.log(`[${nom}] ERREUR ${e.constructor.name}: ${e.message}`);
    for (const k of ['code', 'details', 'detail', 'line', 'column', 'helpMessage'])
      if (e[k] !== undefined) console.log(`  ${k} =`, JSON.stringify(e[k]));
  }
};
essaie('json direct', () => json.parseResponse(`Voici l’écran.\n<a2ui-json>${JSON.stringify(messages)}</a2ui-json>\nFin.`));
essaie('json direct, composant inconnu', () => json.parseResponse(
  `<a2ui-json>${JSON.stringify([messages[0], {version: '1.0', updateComponents: {surfaceId: 's1', components: [{id: 'root', component: 'Carrousel'}]}}])}</a2ui-json>`));
essaie('json direct, JSON mal formé', () => json.parseResponse('<a2ui-json>[{"version": "1.0", </a2ui-json>'));

titre('validatePayload(catalogues, messages) — sans modèle, sans état');
essaie('valide', () => validatePayload([catalogue], messages));

titre('A2UI Express : compilation d’un texte SIMULÉ (écrit à la main d’après les consignes)');
const texteExpress = `Voici l’écran.
<a2ui>
surface("s2")
$/form/nom = "Ada"
root = Column([titre, champ, bouton])
titre = Text("Bonjour")
champ = TextField("Nom", $/form/nom, "Votre nom", ?required("Le nom est obligatoire."))
bouton = Button(Text("Valider"), "primary", Event("valider", {nom: $/form/nom}))
</a2ui>`;
essaie('express, parseResponse', () => express.parseResponse(texteExpress));
essaie('express, ExpressCompiler.compile (sans balises)', () =>
  new ExpressCompiler([catalogue]).compile('root = Column([t])\nt = Text("Bonjour")', 's3'));
essaie('express, composant inconnu', () => express.parseResponse('<a2ui>\nroot = Carrousel([])\n</a2ui>'));
essaie('express, propriété hors énumération', () => express.parseResponse('<a2ui>\nroot = Text("x", "geant")\n</a2ui>'));
essaie('express, syntaxe fausse', () => express.parseResponse('<a2ui>\nroot = Column([\n</a2ui>'));

titre('État d’un canevas : un second tour modifie la surface du premier (réponses SIMULÉES)');
const etat = express.createState();
essaie('tour 1', () => express.parseResponse(texteExpress, {state: etat}).filter(p => p.type !== 'text').length + ' bloc(s) A2UI');
essaie('tour 2 (update=true)', () => express.parseResponse(
  '<a2ui>\nsurface("s2", update=true)\ntitre = Text("Bonsoir")\n</a2ui>', {state: etat}));
console.log('surfaces tenues par l’état :', etat.surfaceIds,
  '| texte de « titre » :', etat.getSurface('s2').componentsModel.get('titre').properties.text);

titre('Skills (fichiers de consignes pour un agent)');
essaie('SkillGenerator', () => {
  const lot = new agent.SkillGenerator(new ExpressFormatFactory().createFormat([catalogue])).generateSkillSet();
  return [...lot].map(([fichier, s]) => `${fichier} : ${s.name} (${s.toMarkdown().length} caractères)`);
});

titre('Neutralité vis-à-vis des fournisseurs de modèles');
const pkg = JSON.parse((await import('node:fs')).readFileSync(new URL('../node_modules/@a2ui/agent/package.json', import.meta.url)));
console.log('dépendances de @a2ui/agent :', JSON.stringify(pkg.dependencies), '| peerDependencies :', JSON.stringify(pkg.peerDependencies ?? {}));
