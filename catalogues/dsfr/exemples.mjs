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
  {id:'libre',component:'Libre',html:'<style>h1{display:none}</style><p>Avancement du dossier <progress value="2" max="3"></progress></p>'}
]
const formulaire=[
  {id:'root',component:'Page',enfants:['pile']},
  {id:'pile',component:'Pile',enfants:['titre','liste','cases','radio','lien']},
  {id:'titre',component:'Titre',texte:'Préférences de contact',niveau:1},
  {id:'liste',component:'ListeDeroulante',libelle:'Disponibilité',options:['Matin','Après-midi']},
  {id:'cases',component:'CaseACocher',libelle:'Canaux autorisés',options:['Téléphone','Courriel']},
  {id:'radio',component:'BoutonRadio',libelle:'Fréquence',options:['Chaque semaine','Chaque mois']},
  {id:'lien',component:'Lien',libelle:'Gérer mes préférences',lien:'#preferences'}
]
const suite=[
  {id:'conteneur',component:'Conteneur',enfants:['pile']},
  {id:'pile',component:'Pile',enfants:['etat','mot','pagination']},
  {id:'etat',component:'Badge',texte:'Reçu',severite:'success'},
  {id:'mot',component:'Tag',texte:'Démarches'},
  {id:'pagination',component:'Pagination',page:1,nombre:5}
]
const planche=structuredClone(COMPOSANTS)
planche[0].enfants.push('liste','cases','radio','lien','conteneur')
planche.push(...formulaire.slice(3),...suite)
export const exemples={dossier:COMPOSANTS,preferences:formulaire,planche}
export function creation(nom,surfaceId,catalogId){
  return {version:/** @type {const} */ ('1.0'),createSurface:{surfaceId,catalogId,components:exemples[nom],dataModel:DONNEES}}
}

import {lots} from './lots.mjs'
const directs=lots.filter(l=>l.api.allowedParents)
const elements=lots.filter(l=>!l.api.allowedParents&&l.api.name!=='MotDePasse')
planche[0].enfants.unshift(...directs.filter(l=>l.api.name!=='PiedPage').map(l=>l.exemple.id))
planche[0].enfants.push('parcours','demo_PiedPage')
planche.push(...lots.map(l=>l.exemple),
  {id:'piece',component:'Texte',texte:'Pièce au format PDF.'},
  {id:'parcours',component:'Pile',enfants:elements.map(l=>l.exemple.id)})
