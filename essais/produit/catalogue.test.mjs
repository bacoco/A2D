import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import {exemples,DONNEES} from '../../catalogues/dsfr/exemples.mjs'
import {controle} from '../../catalogues/dsfr/controle.mjs'
import {Coeur} from '../../packages/coeur/index.mjs'

test('Les exemples passent dans Node et chaque contrat figure sur la planche',()=>{
  const coeur=new Coeur(doc,controle)
  for(const [surfaceId,composants] of Object.entries(exemples)){
    coeur.appliquer('creer_surface',{surfaceId,composants,donnees:DONNEES})
    assert.equal(coeur.lire(surfaceId).components.length,composants.length)
  }
  assert.deepEqual(new Set(exemples.planche.map(c=>c.component)),new Set(Object.keys(doc.components)))
  assert.throws(()=>coeur.appliquer('valider',{surfaceId:'s',composants:[{id:'root',component:'Texte',texte:'Essai'}]}),/racine/)
})
test('Le code partagé ne nomme aucun composant ni classe du catalogue',()=>{
  const regle=new RegExp('(?:fr-[a-z]|@codegouvfr|\\b('+Object.keys(doc.components).join('|')+')\\b)')
  for(const f of readdirSync('packages',{recursive:true}).filter(f=>/\.[mt]?jsx?$|\.tsx?$/.test(f))){
    assert.doesNotMatch(readFileSync('packages/'+f,'utf8'),regle,f)
  }
})
test('Les règles des lots et leurs exemples sont vérifiés dans le cœur',()=>{
  const coeur=new Coeur(doc,controle)
  function valider(component,props){
    return coeur.appliquer('valider',{surfaceId:'controle',composants:[
      {id:'root',component:'Page',enfants:['c']},{id:'c',component,...props}
    ]})
  }
  assert.equal(valider('Curseur',{libelle:'Hauteur',min:0,max:10}).valide,true)
  assert.throws(()=>valider('Curseur',{libelle:'Hauteur',min:10,max:0}),/Bornes/)
  assert.throws(()=>valider('IndicateurEtapes',{titre:'Fin',etape:3,total:2}),/Étape/)
  assert.throws(()=>valider('Lien',{libelle:'Lire',lien:'javascript:void(0)'}),/Lien/)
  assert.throws(()=>valider('ContenuMedias',{source:'//exemple.invalid/a.svg',legende:'Test',alternative:''}),/Image/)
  const etats=Object.values(doc.components).map(c=>c.metadata.extensions.dsfr.etat)
  assert.equal(etats.filter(e=>e==='bêta').length,4)
  // Le bloc-marque DSFR est actif : plus aucun composant réservé.
  assert.equal(etats.filter(e=>e==='réservé').length,0)
  assert.equal(etats.length,60)
})

test('L’en-tête et le pied de page restent communs à toutes les pages, sauf la rubrique courante',async()=>{
  const {nouvellePage,communs}=await import('../../catalogues/dsfr/page.mjs')
  const coeur=new Coeur(doc,controle,undefined,communs)
  const entete=id=>coeur.lire(id).components.find(c=>c.component==='Entete')
  coeur.appliquer('creer_surface',{surfaceId:'p1',composants:nouvellePage({nom:'Un'})})
  coeur.appliquer('creer_surface',{surfaceId:'p2',composants:nouvellePage({nom:'Deux'})})
  coeur.appliquer('retoucher',{surfaceId:'p2',id:'marque_entete',proprietes:{rubriqueActive:'Aide'}})
  coeur.appliquer('retoucher',{surfaceId:'p1',id:'marque_entete',proprietes:{titre:'Service',navigation:[{libelle:'Aide',lien:'#aide'}],rubriqueActive:'Accueil'}})
  assert.equal(entete('p2').titre,'Service')
  assert.deepEqual(entete('p2').navigation,[{libelle:'Aide',lien:'#aide'}])
  assert.equal(entete('p2').rubriqueActive,'Aide')
  coeur.appliquer('creer_surface',{surfaceId:'p3',composants:nouvellePage({nom:'Trois'})})
  assert.equal(entete('p3').titre,'Service')
  assert.equal(entete('p3').rubriqueActive,undefined)
  coeur.appliquer('annuler',{surfaceId:'p1'})
  assert.equal(entete('p2').titre,undefined)
})

test('Le gabarit Épure s’applique à tout le projet, puis le DSFR d’origine le retire',async()=>{
  const {z}=await import('zod')
  const {themes}=await import('../../packages/themes/theme.mjs')
  const {gabarits}=await import('../../catalogues/dsfr/gabarits/index.mjs')
  const {nouvellePage,communs}=await import('../../catalogues/dsfr/page.mjs')
  const coeur=new Coeur(doc,controle,undefined,communs)
  coeur.appliquer('creer_surface',{surfaceId:'p1',composants:nouvellePage({nom:'Un'})})
  coeur.appliquer('creer_surface',{surfaceId:'p2',composants:nouvellePage({nom:'Deux'})})
  coeur.appliquer('creer_surface',{surfaceId:'epure',composants:gabarits.epure.exemple.composants})
  const outils={},options={coeur,gabarits,projet:{}}
  themes((nom,_schema,_d,fn)=>{outils[nom]=fn},options,z.string())
  const marque=id=>coeur.lire(id).components.find(c=>c.component==='Entete').marque
  const t=outils.appliquer_gabarit({gabarit:'epure'})
  assert.equal(t.mode,'libre');assert.equal(t.gabarit,'epure')
  assert.equal(t.styles['*'].light.primary,'#0071e3')
  assert.match(options.projet.design,/Épure/)
  assert.equal(marque('p1'),'aucune');assert.equal(marque('p2'),'aucune')
  assert.equal(outils.modifier_theme({palette:'nature'}).gabarit,'epure')
  const r=outils.restaurer_theme({complet:true})
  assert.equal(r.mode,'officiel');assert.equal(r.gabarit,undefined)
  assert.equal(options.projet.design,undefined)
  assert.equal(marque('p1'),undefined);assert.equal(marque('p2'),undefined)
})

test('Chaque gabarit a un thème valide, des contrastes de texte d’au moins 4,5:1 et un DESIGN.md',async()=>{
  const {z}=await import('zod')
  const {wcagContrast}=await import('culori')
  const {themes}=await import('../../packages/themes/theme.mjs')
  const {gabarits}=await import('../../catalogues/dsfr/gabarits/index.mjs')
  const schemas={},outils={},options={coeur:new Coeur(doc,controle),gabarits,projet:{}}
  themes((nom,schema,_d,fn)=>{schemas[nom]=z.object(schema).strict();outils[nom]=fn},options,z.string())
  assert.ok(Object.keys(gabarits).length>=11)
  for(const [cle,g] of Object.entries(gabarits)){
    schemas.modifier_theme.parse({light:g.theme.light,dark:g.theme.dark})
    for(const mode of ['light','dark']){
      const v=g.theme[mode],paires=[['foreground','background'],['foreground','card'],['muted-foreground','background'],['primary-foreground','primary'],['primary','background'],['accent-foreground','accent'],['destructive-foreground','destructive']]
      for(const [a,b] of paires)assert.ok(wcagContrast(v[a],v[b])>=4.5,`${cle} ${mode} ${a}/${b} ${wcagContrast(v[a],v[b]).toFixed(2)}`)
    }
    assert.match(g.design,new RegExp('# DESIGN.md · '+g.nom))
    const t=outils.appliquer_gabarit({gabarit:cle})
    assert.equal(t.gabarit,cle);assert.equal(t.aspect,g.aspect??t.aspect)
  }
  assert.equal(outils.appliquer_gabarit({gabarit:'nuit'}).aspect,'dark')
})

test('La structure de page de chaque DESIGN.md de gabarit est acceptée par le catalogue',async()=>{
  const {gabarits}=await import('../../catalogues/dsfr/gabarits/index.mjs')
  const coeur=new Coeur(doc,controle)
  for(const [cle,g] of Object.entries(gabarits)){
    const bloc=g.design.match(/```json\n([\s\S]*?)\n```/)
    assert.ok(bloc,cle+' : pas de structure JSON')
    const composants=JSON.parse(bloc[1])
    coeur.appliquer('creer_surface',{surfaceId:'structure_'+cle,composants})
    assert.equal(coeur.lire('structure_'+cle).components.length,composants.length,cle)
  }
})

test('Un ajout sans rang va avant le pied de page, et jamais avant l’en-tête',async()=>{
  const {nouvellePage,communs}=await import('../../catalogues/dsfr/page.mjs')
  const coeur=new Coeur(doc,controle,undefined,communs)
  coeur.appliquer('creer_surface',{surfaceId:'p',composants:nouvellePage({nom:'Un'})})
  const avant=coeur.lire('p').components[0].enfants
  coeur.appliquer('ajouter_composant',{surfaceId:'p',parent:'root',id:'a',component:'Texte',proprietes:{texte:'A'}})
  coeur.appliquer('ajouter_composant',{surfaceId:'p',parent:'root',position:0,id:'b',component:'Texte',proprietes:{texte:'B'}})
  const apres=coeur.lire('p').components[0].enfants
  const type=id=>coeur.lire('p').components.find(c=>c.id===id).component
  assert.equal(type(apres.at(-1)),'PiedPage');assert.equal(apres.at(-2),'a')
  assert.notEqual(apres[0],'b');assert.equal(apres.length,avant.length+2)
})

test('Les palettes de la communauté tweakcn et un CSS tweakcn complet passent dans le thème',async()=>{
  const {z}=await import('zod')
  const {themes,lireCSS}=await import('../../packages/themes/theme.mjs')
  const communaute=JSON.parse(readFileSync('packages/themes/communaute.json','utf8'))
  const schemas={},outils={},options={coeur:new Coeur(doc,controle),projet:{}}
  themes((nom,schema,_d,fn)=>{schemas[nom]=z.object(schema).strict();outils[nom]=fn},options,z.string())
  assert.ok(Object.keys(communaute).length>=10)
  for(const [cle,c] of Object.entries(communaute)){
    assert.ok(c.auteur&&c.jaime>0&&c.source.startsWith('https://tweakcn.com/themes/'),cle)
    // Chaque valeur reprise doit passer le schéma du thème, comme une saisie.
    schemas.modifier_theme.parse({light:c.light,dark:c.dark})
    assert.equal(outils.modifier_theme({palette:cle}).styles['*'].light['shadow-color'],c.light['shadow-color'])
  }
  const lu=lireCSS(`:root{--primary:oklch(0.62 0.19 260);--radius:0.75rem;--letter-spacing:-0.025em;--shadow-color:hsl(0 0% 0%);--shadow-opacity:0.18;--shadow-blur:8px;--shadow-spread:-2px;--shadow-offset-x:0px;--shadow-offset-y:4px;--tracking-normal:0em}
.dark{--primary:oklch(0.7 0.15 260)}`)
  assert.deepEqual(Object.keys(lu.light).sort(),['letter-spacing','primary','radius','shadow-blur','shadow-color','shadow-offset-x','shadow-offset-y','shadow-opacity','shadow-spread'])
})
