import {dimensions} from './dimensions.mjs'
import {fond} from './fonds.mjs'
// LA source unique du mini-catalogue : les contrats (nom + schéma Zod + parents/enfants permis), SANS React.
// Tout le reste en découle :
//   - les composants React du catalogue DSFR enveloppent ces contrats par createComponentImplementation ;
//   - `new Catalog(id, '1.0', CONTRATS, …).toJson()` donne le catalogue.json lu par @a2ui/agent dans Node.
// Les noms de composants et de propriétés sont en français ; la traduction vers react-dsfr est dans src/dsfr/adaptateur.ts.
import {z} from 'zod';
import {Catalog, type ComponentApi} from '@a2ui/web_core';
import {CommonSchemas, spec} from '@a2ui/web_core/v1_0';

const {DynamicString, ChildList, Action} = CommonSchemas;

/**
 * Le schéma d'un composant : objet strict + description.
 * Constaté par l'exécution : `.describe()` posé sur le schéma d'un composant est PERDU par `Catalog.toJson()`,
 * sauf si le schéma est annoté par `spec(…, {mixins})` (la forme du catalogue de base officiel). Les descriptions
 * des propriétés, elles, passent toujours.
 */
const composant = <T extends z.ZodRawShape>(description: string, forme: T) =>
  spec(z.object({...forme,fond,...dimensions}).strict().describe(description), {mixins: ['ComponentCommon']});

export const PageApi = {
  name: 'Page',
  schema: composant('Racine de l’écran. Pour changer la couleur du fond de page, retoucher fond sur root. Une demande de fond sans cible désigne la page.', {presentation:z.enum(['lecture','pratique','impact']).optional(),studio:z.enum(['artwork','type','color','export']).optional(),composition:z.enum(['revue','guide','editorial']).optional().describe('Editorial uses a two-panel layout, with artwork and an area for content and actions.'),enfants: ChildList.describe('Les composants de la page, de haut en bas.')}),
  allowedParents: ['Surface'],
};

export const GrilleApi = {
  name: 'Grille',
  schema: composant('Rangée de 12 unités de large, avec gouttières. Ne contient que des Colonne.', {enfants: ChildList.describe('Des Colonne uniquement.')}),
  allowedChildren: ['Colonne'],
};

export const ColonneApi = {
  name: 'Colonne',
  schema: composant('Colonne d’une Grille.', {
    largeur: z.number().int().min(1).max(12).describe('Largeur en douzièmes de la rangée (1 à 12).'),
    enfants: ChildList.describe('Le contenu de la colonne.'),
  }),
  allowedParents: ['Grille'],
};

export const TitreApi = {
  name: 'Titre',
  schema: composant('Titre de section.', {
    texte: DynamicString.describe('Le texte du titre.'),
    couleur: z.enum(['standard','bleu','rouge','vert']).optional().describe('Couleur du titre à la demande explicite de l’utilisateur.'),
    niveau: z.number().int().min(1).max(6).describe('Niveau du titre, de 1 (le plus haut) à 6.'),
    tailleTitre: z.enum(['normale','grande','tres-grande','geante']).optional().describe('Taille d’affichage, indépendante du niveau : grande, tres-grande ou geante pour un titre plus gros.'),
    alignement: z.enum(['gauche','centre','droite']).optional().describe('Alignement horizontal du titre.'),
    styleTitre: z.enum(['droit','italique']).optional().describe('« italique » pour un titre en italique.'),
  }),
};

export const TexteApi = {
  name: 'Texte',
  schema: composant('Paragraphe de texte.', {
    texte: DynamicString.describe('Le texte du paragraphe.'),
    taille: z.enum(['chapeau', 'normal', 'petit']).optional().describe('« chapeau » pour une phrase d’introduction.'),
  }),
};

export const BoutonApi = {
  name: 'Bouton',
  schema: composant('Bouton d’action.', {
    libelle: DynamicString.describe('Le texte du bouton.'),
    action: Action.optional().describe('L’événement envoyé à l’agent au clic ; facultatif, la navigation passe par les liens du projet.'),
    priorite: z.enum(['primaire', 'secondaire', 'tertiaire']).optional().describe('Un seul bouton « primaire » par écran.'),
  }),
};

export const GroupeBoutonsApi = {
  name: 'GroupeBoutons',
  schema: composant('Boutons alignés côte à côte. Ne contient que des Bouton.', {
    enfants: ChildList.describe('Des Bouton uniquement.'),
    alignement: z.enum(['gauche', 'centre', 'droite']).optional(),
  }),
  allowedChildren: ['Bouton'],
};

export const ChampSaisieApi = {
  name: 'ChampSaisie',
  schema: composant('Champ de saisie d’une ligne.', {
    libelle: DynamicString.describe('L’intitulé du champ.'),
    valeur: DynamicString.optional().describe('Lier au modèle de données, par exemple {"@path": "/nom"}. Sans valeur, le champ reste libre dans la maquette.'),
    aide: DynamicString.optional().describe('Texte d’aide sous l’intitulé.'),
  }),
};

export const OngletsApi = {
  name: 'Onglets',
  schema: composant('Groupe d’onglets. Ne contient que des Onglet.', {enfants: ChildList.describe('Des Onglet uniquement.')}),
  allowedChildren: ['Onglet'],
};

export const OngletApi = {
  name: 'Onglet',
  schema: composant('Un onglet et son contenu. Toujours dans un composant Onglets.', {
    libelle: DynamicString.describe('Le texte de l’onglet.'),
    enfants: ChildList.describe('Le contenu affiché quand l’onglet est choisi.'),
  }),
  allowedParents: ['Onglets'],
};

export const TableauApi = {
  name: 'Tableau',
  schema: composant('Tableau de données en lecture seule.', {
    titre: DynamicString.describe('La légende du tableau.'),
    entetes: z.array(z.string()).describe('Les intitulés de colonnes.'),
    lignes: z.array(z.array(DynamicString)).describe('Les lignes ; chaque ligne est la liste de ses cellules.'),
  }),
};

export const AlerteApi = {
  name: 'Alerte',
  schema: composant('Message mis en avant.', {
    severite: z.enum(['info', 'succes', 'avertissement', 'erreur']),
    titre: DynamicString,
    description: DynamicString.optional(),
  }),
};

export const CarteApi = {
  name: 'Carte',
  schema: composant('Carte de présentation d’un contenu.', {
    titre: DynamicString,
    description: DynamicString.optional(),
    lien: z.string().optional().describe('Adresse ouverte au clic sur le titre.'),
  }),
};

export const FilArianeApi = {
  name: 'FilAriane',
  schema: composant('Fil d’Ariane.', {
    segments: z.array(z.object({libelle: z.string(), lien: z.string()}).strict()).describe('Les pages parentes, de la plus haute à la plus proche.'),
    pageCourante: DynamicString.describe('Le nom de la page affichée.'),
  }),
};

export const LibreApi = {
  name: 'Libre',
  schema: composant('Dernier recours quand aucun composant du catalogue ne convient : un fragment HTML.', {
    html: DynamicString.describe('Fragment HTML. Il est nettoyé avant affichage : scripts et attributs on… sont retirés.'),
  }),
};

export const BASE: ComponentApi[] = [
  PageApi, GrilleApi, ColonneApi, TitreApi, TexteApi, BoutonApi, GroupeBoutonsApi, ChampSaisieApi,
  OngletsApi, OngletApi, TableauApi, AlerteApi, CarteApi, FilArianeApi, LibreApi,
];

export const INSTRUCTIONS =
  'largeurPct règle la largeur en pourcentage du parent, hauteurMin la hauteur minimale en pixels. Zéro rétablit la taille naturelle. Pour juxtaposer deux éléments, utiliser placer avec un repere et un cote gauche ou droite. '+
  'La propriété fond change le fond du composant. Sans cible, appliquer le fond à root. standard rétablit le fond par défaut. '+
  'Compose chaque écran autour de la tâche de la personne. Donne un titre précis de niveau 1, une introduction courte si utile et une action principale visible avec un verbe concret. '+
  'Aligne les contenus liés et espace les groupes avec Pile. Réserve une colonne secondaire à une aide utile, sans multiplier les cadres ni répéter les titres. '+
  'Hiérarchise les sous-titres, garde des lignes lisibles, vérifie le contraste et supprime tout élément décoratif sans fonction. '+
  'Catalogue DSFR de Shape. La racine est toujours une Page. Chaque page commence par un Entete (bloc-marque avec Marianne et « République française ») et finit par un PiedPage : ne les supprime pas et ne les recrée pas, mais modifie leurs propriétés quand on te le demande : tout l’en-tête se règle par l’Entete (titre, sousTitre, badge, tailles, styles, couleur, alignement, marque, accesRapides, recherche, navigation), et le menu de la page est sa propriété navigation, jamais un composant NavigationPrincipale. L’en-tête et le pied de page sont communs à toutes les pages du projet : les modifier sur une page les modifie partout, sauf rubriqueActive, propre à chaque page. Une Grille ne contient que des Colonne, ' +
  'dont les largeurs font 12 au total. Un GroupeBoutons ne contient que des Bouton. Les Onglets ne contiennent que des Onglet. ' +
  'N’emploie Libre que si aucun autre composant ne convient. Exemple de liste avec les propriétés au premier niveau, sans tirets dans les identifiants : [{"id":"root","component":"Page","enfants":["entete","intro"]},{"id":"entete","component":"Titre","niveau":1,"texte":"Accueil"},{"id":"intro","component":"Texte","texte":"Bienvenue"}].';

export const ID_CATALOGUE = 'https://a2dsfr.example/catalogues/dsfr/v1/catalogue.json';

export const OPTIONS_CATALOGUE = {instructions: INSTRUCTIONS, title: 'Catalogue DSFR 1.14.2'};

/** Le catalogue de contrats seuls (aucun rendu) : c'est lui qu'on sérialise pour Node. */
export const catalogueContrats = () => new Catalog(ID_CATALOGUE, '1.0', CONTRATS, [], OPTIONS_CATALOGUE);

const choix = {libelle:DynamicString, options:z.array(z.string()).min(1)}
const ajouts = [
  {name:'Lien', schema:composant('Accès à une ressource.',{libelle:DynamicString,lien:z.string()})},
  {name:'ListeDeroulante', schema:composant('Choix unique dans une liste longue.',choix)},
  {name:'CaseACocher',schema:composant('Choix multiples indépendants.',choix)},
  {name:'BoutonRadio',schema:composant('Choix exclusif parmi quelques options.',choix)},
  {name:'Badge',schema:composant('État non interactif.',{texte:DynamicString,severite:z.enum(['info','success','error','warning','new']).optional()})},
  {name:'Tag',schema:composant('Mot clé court.',{texte:DynamicString})},
  {name:'Pagination',schema:composant('Parcourir plusieurs pages.',{nombre:z.number().int().min(1).max(500),page:z.number().int().min(1)})},
  {name:'Pile',schema:composant('Éléments espacés verticalement.',{enfants:ChildList})},
  {name:'Conteneur',schema:composant('Centrer une section.',{enfants:ChildList})}
]
import {lots} from './lots.mjs'
export const CONTRATS:ComponentApi[]=[...BASE,...ajouts,...lots.map(l=>l.api)]
