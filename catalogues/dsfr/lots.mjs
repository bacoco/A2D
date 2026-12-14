import {dimensions} from './dimensions.mjs'
import {fond} from './fonds.mjs'
import {z} from 'zod'
import {CommonSchemas,spec} from '@a2ui/web_core/v1_0'
const texte=z.string().min(1)
const titre={titre:texte}
// Le bloc-marque prend l'intitulé officiel par défaut (marque.mjs) ; le nom du service est facultatif, sa taille et son italique réglables.
const marque={titre:texte.optional(),ministere:texte.optional(),tailleTitre:z.enum(['normale','grande','tres-grande']).optional(),styleTitre:z.enum(['droit','italique']).optional()}
const contenu={texte}
const libelle={libelle:texte}
const liens={liens:z.array(z.object({...libelle,lien:texte}).strict()).min(1)}
const choix={...libelle,options:z.array(texte).min(1).max(5)}
const rubriques={liens:[{libelle:'Démarches',lien:'#demarches'},{libelle:'Aide',lien:'#aide'}]}
const enfants={enfants:CommonSchemas.ChildList}
const bouton='Boutons FranceConnect et ProConnect'
/** @type {Array<[string,string,string|null,string|null,string,import("zod").ZodRawShape,Record<string,unknown>]>} */
const lignes=[
  ['Entete','En-tête','header',null,'Bloc-marque (Marianne, République française, devise) puis nom du service (titre), dont la taille (tailleTitre : normale, grande, tres-grande) et le style (styleTitre : droit ou italique) se règlent. Toujours premier enfant de la page.',marque,{titre:'Mes démarches'}],
  ['PiedPage','Pied de page','footer',null,'Bloc-marque et liens de fin de page. Toujours dernier enfant de la page.',{ministere:texte.optional(),liens:liens.liens.optional()},rubriques],
  ['NavigationPrincipale','Navigation principale','nav','MainNavigation','Accéder aux rubriques principales.',liens,rubriques],
  ['MenuLateral','Menu latéral','sidemenu','SideMenu','Naviguer dans une rubrique.',{...titre,...liens},{titre:'Mon espace',...rubriques}],
  ['BlocMarque','Bloc marque',null,null,'Marianne, intitulé du ministère et devise, seuls.',{ministere:texte.optional()},{}],
  ['LiensEvitement',"Liens d'évitement",'skiplinks','SkipLinks','Accéder directement au contenu au clavier.',liens,{liens:[{libelle:'Contenu',lien:'#demarches'}]}],
  ['IndicateurEtapes','Indicateur d’étapes','stepper','Stepper','Situer une étape du parcours.',
    {...titre,etape:z.number().int().positive(),total:z.number().int().min(2)},{titre:'Mes informations',etape:2,total:3}],
  ['Formulaire','Formulaire','fieldset',null,'Regrouper des champs sans envoi externe.',{...titre,...enfants},{titre:'Accès au dossier',enfants:['demo_MotDePasse']}],
  ['MotDePasse','Mot de passe','password','Input','Saisie masquée de démonstration.',libelle,{libelle:'Mot de passe de démonstration'}],
  ['AjoutFichier','Ajout de fichier','upload-group','Upload','Choisir une pièce locale sans transfert.',libelle,{libelle:'Joindre un justificatif'}],
  ['Interrupteur','Interrupteur','toggle','ToggleSwitch','Activer un réglage.',libelle,{libelle:'Recevoir les notifications'}],
  ['ControleSegmente','Contrôle segmenté','segmented','SegmentedControl','Choisir une vue.',choix,{libelle:'Affichage',options:['Liste','Calendrier']}],
  ['Curseur','Curseur','range','Range','Choisir une valeur entre deux bornes.',{...libelle,min:z.number(),max:z.number()},{libelle:'Distance en kilomètres',min:0,max:100}],
  ['BarreRecherche','Barre de recherche','search-bar','SearchBar','Saisir une recherche.',libelle,{libelle:'Rechercher une démarche'}],
  ['Modale','Modale','modal','Modal','Ouvrir une boîte de dialogue.',{...titre,...contenu},{titre:'Voir les conditions',texte:'Les pièces doivent être lisibles.'}],
  ['Accordeon','Accordéon','accordion','Accordion','Déplier un complément.',{...titre,...enfants},{titre:'Pièces acceptées',enfants:['piece']}],
  ['Sommaire','Sommaire','summary','Summary','Accéder aux sections de la page.',liens,rubriques],
  ['Infobulle','Infobulle','tooltip','Tooltip','Préciser un terme.',{...libelle,...contenu},{libelle:'Référence',texte:'Indiquée sur votre courrier.'}],
  ['Tuile','Tuile','tile','Tile','Donner accès à une démarche.',{...titre,lien:texte},{titre:'Consulter mon dossier',lien:'#demarches'}],
  ['MiseEnAvant','Mise en avant','callout','CallOut','Faire ressortir une information.',{...titre,...contenu},{titre:'Avant de commencer',texte:'Préparez vos documents.'}],
  ['MiseEnExergue','Mise en exergue','highlight','Highlight','Souligner un extrait.',contenu,{texte:'Gardez votre numéro de dossier.'}],
  ['Citation','Citation','quote','Quote','Citer une personne.',{...contenu,auteur:texte},{texte:'Je souhaite suivre ma demande.',auteur:'Exemple de demande'}],
  ['ContenuMedias','Contenu médias','content-media','ContentMedia','Illustrer avec une image du service.',{source:texte,alternative:z.string(),legende:texte},{source:'/illustration.svg',alternative:'Trois documents',legende:'Pièces du dossier'}],
  ['BandeauInformation',"Bandeau d'information importante",'notice','Notice','Signaler une information importante.',titre,{titre:'Maintenance programmée'}],
  ['Transcription','Transcription','transcription','Accordion','Déplier la transcription du média.',contenu,{texte:'Trois documents constituent le dossier.'}],
  ['Partage','Partage','share','Share','Proposer un partage par courriel.',titre,{titre:'Partager cette démarche'}],
  ['SelecteurLangues','Sélecteur de langues','translate','LanguageSelect','Choisir une langue dans la maquette.',{langues:z.array(texte).min(2)},{langues:['fr','en']}],
  ['ParametresAffichage',"Paramètres d'affichage",'display','Display','Paramètres du thème. Pour une icône ou un logo cliquable jour/nuit en haut à droite de l’en-tête, ajouter à la racine avec mode jourNuit. Emplacement automatique même sans en-tête. Pour aligner le bouton sur la ligne d’un élément du contenu principal, renseigner alignerAvec avec son identifiant (enfant direct de root). Pour un bouton existant, retoucher uniquement alignerAvec sans changer les enfants. Une chaîne vide rétablit la position automatique.',{alignerAvec:z.string().optional(),mode:z.enum(['jourNuit','dialogue']).optional()},{}],
  ['FranceConnect',bouton,'connect','FranceConnectButton','Présenter la connexion des particuliers sans authentification.',{},{}],
  ['ProConnect',bouton,'connect','ProConnectButton','Présenter la connexion professionnelle sans authentification.',{},{}],
  ['GestionConsentement','Gestionnaire de consentement','consent-banner',null,'Présenter un choix local sans traceurs.',contenu,{texte:'Autoriser la mesure d’audience ?'}],
  ['LettreInformation',"Lettre d'information et réseaux sociaux",'follow','Follow','Présenter une invitation à la lettre.',{...titre,lien:texte},{titre:'La lettre des démarches',lien:'#lettre'}],
  ['EnteteConnectee','En-tête connectée','header',null,'Bêta. Espace du compte sans marque.',{...titre,compte:texte},{titre:'Mes démarches',compte:'Mon compte'}],
  ['MenuDeroulant','Menu déroulant','menu','MainNavigation','Bêta. Déplier des choix de navigation.',{...titre,...liens},{titre:'Accès rapides',...rubriques}],
  ['ListeRiche','Liste déroulante riche','select',null,'Bêta. Filtrer des options par saisie.',choix,{libelle:'Commune',options:['Paris','Lyon','Lille']}],
  ['NavigationTertiaire','Navigation tertiaire','nav','MainNavigation','Bêta. Troisième niveau de navigation.',liens,rubriques]
]
export const lots=lignes.map(([name,fiche,classe,react,description,forme,exemple])=>({
  api:{name,schema:spec(z.object(/** @type {any} */({...forme,fond,...dimensions})).strict().describe(description),{mixins:['ComponentCommon']}),
    ...(['Entete','PiedPage','LiensEvitement','EnteteConnectee','NavigationPrincipale'].includes(name)?{allowedParents:['Page']}:{}),
    ...(name==='Formulaire'?{allowedChildren:['MotDePasse','ChampSaisie','CaseACocher','BoutonRadio','ListeDeroulante','AjoutFichier','Bouton','Interrupteur','ControleSegmente','Curseur','Texte']}:{} )},
  fiche,classe,react,exemple:{id:'demo_'+name,component:name,...exemple},
  etat:description.startsWith('Bêta')?'bêta':'composant'
}))
