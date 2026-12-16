import test from 'node:test'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {mettreEnForme} from '../../packages/llm/forme.mjs'
import {contrats} from '../../packages/llm/contrats.mjs'
import {JSDOM} from 'jsdom'
import {defautsRendu,rendusTemporaires} from '../../packages/llm/rendu.mjs'
import {consigneRefonte,communs,nouvellePage,preparerRefonte} from '../../catalogues/dsfr/page.mjs'
import {controle} from '../../catalogues/dsfr/controle.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}

const creer=nom=>nouvellePage({nom,description:'Introduction'})
const signature=s=>createHash('sha256').update(JSON.stringify(s)).digest('hex')

test('Un brouillon a son titre sans surtitre ni largeur héritée, les rubriques liées restent accessibles',()=>{
  const page=nouvellePage({nom:'Suivi',rubrique:'Dossier',sections:[{titre:'Aide',texte:'Contact'}]})
  assert.equal(page[0].composition,undefined)
  assert.equal(page[0].enfants[1],'titre')
  assert.ok(!page.some(c=>c.id==='rubrique'))
  const ancien=structuredClone(page)
  ancien[0].composition='guide'
  ancien[0].enfants.splice(1,0,'rubrique')
  ancien.push({id:'rubrique',component:'Texte',texte:'Dossier',taille:'petit'})
  assert.deepEqual(preparerRefonte(ancien,[]),page)
  assert.ok(preparerRefonte(ancien,['rubrique'])[0].enfants.includes('rubrique'))
  assert.equal(ancien[0].composition,'guide')
})

test('Les contrats courts couvrent tout le catalogue, les contraintes et les champs communs',()=>{
  const texte=contrats(doc.components)
  assert.ok(texte.length<JSON.stringify(doc.components).length/4)
  for(const [nom,c] of Object.entries(doc.components)){
    const ligne=texte.split('\n').find(l=>l.startsWith(nom+' {'))
    assert.ok(ligne,nom)
    const s=c.allOf.at(-1)
    for(const k of Object.keys(s.properties).filter(k=>k!=='component')){
      const champ=k+(s.required.includes(k)?'':'?')+':'
      assert.ok(ligne.includes(champ)||texte.split('\n')[1].includes(champ),nom+' '+k)
    }
  }
  assert.match(texte,/enfants permis Colonne/)
  assert.match(texte,/largeur:integer minimum=1 maximum=12/)
  assert.equal(texte.match(/rotation\?:/g).length,1)
})

test('remplacer_arbre remplace en une version, conserve les données et permet annulation et rétablissement',async t=>{
  const coeur=new Coeur(doc,controle,undefined,communs)
  const client=await clientLocal({doc,coeur,exemples:{},nouvellePage})
  t.after(()=>client.close())
  const surfaceId='a'
  const appel=(name,args)=>client.callTool({name,arguments:{surfaceId,...args}})
  const ecrire=async(name,args)=>assert.ok(!(await appel(name,args)).isError,name)
  await ecrire('creer_surface',{composants:creer('Avant'),donnees:{etat:'actif'}})
  await ecrire('creer_surface',{surfaceId:'b',composants:creer('Voisine')})
  const avant=coeur.lire('a'),autre=coeur.lire('b'),composants=creer('Après')
  composants[0].enfants.splice(2,1)
  composants.splice(composants.findIndex(c=>c.id==='intro'),1)
  const version=coeur.versions('a').at(-1).numero,empreinte=signature(avant)
  for(const tentative of [{version:version+1},{empreinte:'périmée'},{composants:[...composants,composants[1]]},
    {composants:composants.slice(1)},{composants:composants.slice(0,-1)},
    {composants:[...composants,{id:'seul',component:'Texte',texte:'orphelin'}]}]){
    assert.equal((await appel('remplacer_arbre',{composants,...tentative})).isError,true,JSON.stringify(tentative))
    assert.deepEqual(coeur.lire('a'),avant)
    assert.equal(coeur.versions('a').at(-1).numero,version)
  }
  await ecrire('remplacer_arbre',{composants,version,empreinte})
  assert.deepEqual(coeur.lire('a'),{...avant,components:composants})
  assert.equal(coeur.versions('a').at(-1).numero,version+1)
  assert.deepEqual(coeur.lire('b'),autre)
  await ecrire('annuler',{})
  assert.deepEqual(coeur.lire('a'),avant)
  await ecrire('retablir',{})
  assert.deepEqual(coeur.lire('a').components,composants)
})

test('La capture utilise une copie temporaire et la retire même en cas d’échec',async()=>{
  const surface={surfaceId:'p',components:creer('Test')}
  let id
  const rendus=rendusTemporaires(async a=>{
    assert.equal(a.controle,true)
    id=a.essai
    assert.deepEqual(rendus.lire(id),surface)
    throw Error('indisponible')
  })
  await assert.rejects(rendus.verifier(surface),/indisponible/)
  assert.ok(id)
  assert.equal(rendus.lire(id),undefined)
})

test('La mise en forme renvoie la capture refusée avec le guide entier et publie seulement le rendu corrigé',async t=>{
  const guide=readFileSync(new URL('../../packages/mcp/guide-design.md',import.meta.url),'utf8')
  const originale={surfaceId:'p',components:creer('Avant'),dataModel:{}}
  const envois=[],ecritures=[]
  const lire=async(n,a)=>{
    if(n==='lire_projet')return {pages:[{id:'p',nom:'Test'}],liens:[]}
    if(n==='lire_surface')return originale
    if(n==='remplacer_arbre')ecritures.push(a)
    return {}
  }
  t.mock.method(globalThis,'fetch',async(_,options)=>{
    const messages=JSON.parse(options.body).messages
    envois.push(messages)
    const composants=creer('Proposition '+envois.length)
    if(envois.length===1)composants.pop()
    return Response.json({choices:[{message:{content:JSON.stringify({composants})}}]})
  })
  const verifier=async surface=>{
    assert.equal(ecritures.length,0)
    assert.ok(surface.components.some(c=>c.id==='marque_pied'))
    return {data:'YWJj',defauts:envois.length===2?['Débordement']:[]}
  }
  const r=await mettreEnForme(lire,{modele:'m',vision:true},doc,undefined,{surfaceId:'p'},{communs,consigneRefonte,preparerRefonte,verifier})
  assert.equal(r.essais,3)
  for(const m of envois)assert.ok(m[0].content.startsWith(guide))
  assert.ok(envois[0][0].content.includes(consigneRefonte))
  assert.match(envois[1].at(-1).content,/marque_pied/)
  assert.match(envois[2].at(-1).content[0].text,/Débordement/)
  assert.equal(envois[2].at(-1).content.at(-1).image_url.url,'data:image/png;base64,YWJj')
  assert.deepEqual(ecritures,[{surfaceId:'p',composants:creer('Proposition 3'),empreinte:signature(originale)}])
})

test('Le navigateur signale le bloc et le niveau de titre manquant, les images cassées et le débordement',t=>{
  const {window}=new JSDOM('<div data-numero="1"><main><h1>Aide</h1><div data-noeud="infos"><h3>Contact</h3></div></main></div>',{runScripts:'outside-only'})
  t.after(()=>window.close())
  const doc=window.document,main=doc.querySelector('main')
  // JSDOM ne calcule pas la géométrie. On simule explicitement la visibilité et les deux largeurs.
  main.innerText=main.textContent
  window.HTMLElement.prototype.getClientRects=()=>[{}]
  const verifier=window.eval('('+defautsRendu.toString()+')')
  assert.match(verifier().join(' '),/infos.*niveau 3.*niveau 2/)
  main.querySelector('div').insertAdjacentHTML('beforebegin','<h2>Assistance</h2>')
  assert.equal(verifier().length,0)
  Object.defineProperties(doc.documentElement,{scrollWidth:{value:1600},clientWidth:{value:1440}})
  main.append(doc.createElement('img'))
  const erreurs=verifier().join(' ')
  assert.match(erreurs,/déborde/)
  assert.match(erreurs,/non chargée/)
  assert.match(erreurs,/Alternative/)
})

test('Un échec de rendu persistant laisse le projet intact et ne régénère pas la même photo',async t=>{
  const originale={surfaceId:'p',components:creer('Avant'),dataModel:{}}
  const composants=creer('Après')
  composants[0].enfants.splice(2,0,'image')
  composants.push({id:'image',component:'ContenuMedias',source:'/images/photo.png',alternative:'Jardin'})
  const photos=[{cle:'/images/photo.png',description:'Jardin'}]
  let publications=0,captures=0,generations=0
  const lire=async(n)=>{
    if(n==='lire_projet')return {pages:[{id:'p',nom:'Test'}],liens:[]}
    if(n==='lire_surface')return originale
    if(n==='remplacer_arbre')publications++
    return {}
  }
  t.mock.method(globalThis,'fetch',async()=>Response.json({choices:[{message:{content:JSON.stringify({composants,photos})}}]}))
  const verifier=async()=>{captures++;return {data:'YWJj',defauts:['Image non chargée.']}}
  const generer=async()=>{generations++;return {source:'/images/jardin.png'}}
  await assert.rejects(mettreEnForme(lire,{modele:'m'},doc,generer,{surfaceId:'p'},{verifier}),/Image non chargée/)
  assert.equal(captures,3)
  assert.equal(publications,0)
  assert.equal(generations,1)
})

test('Une ligne exprimée en parts garde son rapport exact et une grille ambiguë reste soumise au validateur',()=>{
  const ligne=(...parts)=>[{id:'g',component:'Grille',enfants:parts.map((_,i)=>String(i))},
    ...parts.map((largeur,i)=>({id:String(i),component:'Colonne',largeur}))]
  for(const [avant,apres] of [[[6],[12]],[[2,1],[8,4]],[[8,4],[8,4]],[[5,2],[5,2]],[[0,6],[0,6]]]){
    const c=ligne(...avant)
    assert.deepEqual(preparerRefonte(c,[]),ligne(...apres))
    assert.deepEqual(c,ligne(...avant))
  }
})
