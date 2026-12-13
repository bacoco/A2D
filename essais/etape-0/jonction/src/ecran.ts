// Les messages A2UI 1.0 de l'écran d'essai. Les mêmes objets servent à l'affichage (navigateur, jsdom)
// et à la validation dans Node (@a2ui/agent).
import {ID_CATALOGUE} from './contrats';

export const DONNEES = {nom: 'Ada', message: 'Dossier nº 2026-001'};

export const COMPOSANTS = [
  {id: 'root', component: 'Page', enfants: ['fil', 'titre', 'chapeau', 'alerte', 'grille', 'groupe', 'seul', 'onglets', 'libre']},
  {id: 'fil', component: 'FilAriane', segments: [{libelle: 'Accueil', lien: '#accueil'}, {libelle: 'Dossiers', lien: '#dossiers'}], pageCourante: 'Dossier 2026-001'},
  {id: 'titre', component: 'Titre', texte: 'Suivi du dossier', niveau: 1},
  {id: 'chapeau', component: 'Texte', texte: {'@path': '/message'}, taille: 'chapeau'},
  {id: 'alerte', component: 'Alerte', severite: 'info', titre: 'Pièce attendue', description: 'Un justificatif de domicile est attendu.'},
  {id: 'grille', component: 'Grille', enfants: ['col1', 'col2']},
  {id: 'col1', component: 'Colonne', largeur: 4, enfants: ['champ']},
  {id: 'champ', component: 'ChampSaisie', libelle: 'Nom du demandeur', valeur: {'@path': '/nom'}, aide: 'Tel qu’il figure sur la pièce d’identité'},
  {id: 'col2', component: 'Colonne', largeur: 8, enfants: ['carte']},
  {id: 'carte', component: 'Carte', titre: 'Notice du formulaire', description: 'Comment remplir la demande.', lien: '#notice'},
  {id: 'groupe', component: 'GroupeBoutons', enfants: ['b_valider', 'b_brouillon', 'b_annuler']},
  {id: 'b_valider', component: 'Bouton', libelle: 'Valider', priorite: 'primaire', action: {event: {name: 'valider', context: {nom: {'@path': '/nom'}, fixe: 7}}}},
  {id: 'b_brouillon', component: 'Bouton', libelle: 'Enregistrer le brouillon', priorite: 'secondaire', action: {event: {name: 'brouillon'}}},
  {id: 'b_annuler', component: 'Bouton', libelle: 'Annuler', priorite: 'tertiaire', action: {event: {name: 'annuler'}}},
  {id: 'seul', component: 'Bouton', libelle: 'Bouton seul', action: {event: {name: 'seul', context: {nom: {'@path': '/nom'}}}}},
  {id: 'onglets', component: 'Onglets', enfants: ['o1', 'o2']},
  {id: 'o1', component: 'Onglet', libelle: 'Pièces', enfants: ['o1_texte', 'tableau']},
  {id: 'o1_texte', component: 'Texte', texte: 'Pièces reçues à ce jour.'},
  {id: 'tableau', component: 'Tableau', titre: 'Pièces du dossier', entetes: ['Nº', 'Pièce', 'État'],
    lignes: [['1', 'Pièce d’identité', 'Reçue'], ['2', 'Justificatif de domicile', 'Attendue'], ['3', 'Demandeur', {'@path': '/nom'}]]},
  {id: 'o2', component: 'Onglet', libelle: 'Historique', enfants: ['o2_texte', 'champ_note']},
  {id: 'o2_texte', component: 'Texte', texte: 'Dossier créé le 2 décembre 2026.'},
  {id: 'champ_note', component: 'ChampSaisie', libelle: 'Note', valeur: {'@path': '/note'}},
  {id: 'libre', component: 'Libre', html:
    '<section class="fr-accordion"><h3 class="fr-accordion__title">' +
    '<button type="button" class="fr-accordion__btn" aria-expanded="false" aria-controls="libre-accordeon">Accordéon écrit en HTML brut</button></h3>' +
    '<div class="fr-collapse" id="libre-accordeon"><p>Contenu de l’accordéon du composant Libre.</p></div></section>'},
];

/** L'écran entier, en trois messages. */
export const ecran = (surfaceId = 'ecran') => [
  {version: '1.0', createSurface: {surfaceId, catalogId: ID_CATALOGUE}},
  {version: '1.0', updateComponents: {surfaceId, components: COMPOSANTS}},
  {version: '1.0', updateDataModel: {surfaceId, path: '/', value: DONNEES}},
];

export const maj = (components: unknown[], surfaceId = 'ecran') => [{version: '1.0', updateComponents: {surfaceId, components}}];

// Messages de mise à jour ciblée employés par la page et par les tests (question 4).
export const MAJ_ALERTE = maj([{id: 'alerte', component: 'Alerte', severite: 'succes', titre: 'Pièce reçue', description: 'Le justificatif est arrivé.'}]);
export const MAJ_BOUTON = maj([{id: 'b_brouillon', component: 'Bouton', libelle: 'Brouillon enregistré', priorite: 'secondaire', action: {event: {name: 'brouillon'}}}]);
export const MAJ_ONGLET_TEXTE = maj([{id: 'o2_texte', component: 'Texte', texte: 'Texte de l’onglet 2 remplacé seul.'}]);
export const AJOUT_ONGLET = maj([
  {id: 'onglets', component: 'Onglets', enfants: ['o1', 'o2', 'o3']},
  {id: 'o3', component: 'Onglet', libelle: 'Échanges', enfants: ['o3_texte']},
  {id: 'o3_texte', component: 'Texte', texte: 'Contenu de l’onglet ajouté par message.'},
]);
