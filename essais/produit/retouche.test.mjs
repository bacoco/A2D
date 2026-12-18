import test from 'node:test'
import assert from 'node:assert/strict'
import {Coeur} from '../../packages/coeur/index.mjs'
import {clientLocal} from '../../packages/mcp/http.mjs'
import {retouches} from '../../packages/mcp/retouche.mjs'
import {champRetouchable} from '../../catalogues/dsfr/retouche.mjs'
import {nouvellePage,navigable} from '../../catalogues/dsfr/page.mjs'
import doc from '../../catalogues/dsfr/catalogue.json' with {type:'json'}
import plan from '../../examples/ink-club.json' with {type:'json'}
import {paper} from '../atelier/paper-adaptateur.mjs'
import {verifierLiens} from '../atelier/retouche-graphe.mjs'
import {natif,refusRetouche} from '../../packages/llm/retouche.mjs'
import {llm} from '../../packages/llm/index.mjs'
import {commande} from '../../catalogues/dsfr/commande.mjs'
import {demandeApercu} from '../../packages/chatbot/apercu.mjs'

const page={surfaceId:'home'},cible={...page,id:'action_0'}
const changements={texte:'Choisir un atelier',rayon:18}
async function projet(t){
  const o={doc,coeur:new Coeur(doc),exemples:{},nouvellePage,navigable,champRetouchable,
    rendus:{async verifier(s,theme,id){
      const texte=s.components.find(c=>c.id===id).libelle
      const rayon=theme.styles[s.surfaceId+'/'+id]?.light.radius??'0px'
      return {defauts:[],cible:{texte,rayon,png:'AA=='}}
    }}}
  o.retouches=retouches(o)
  const client=await clientLocal(o)
  t.after(()=>client.close())
  async function lire(name,args={}){
    const r=await client.callTool({name,arguments:args})
    const v=JSON.parse(r.content[0].text)
    if(r.isError)throw Error(v.erreur.message)
    return v
  }
  await lire('valider_plan',plan)
  await lire('piloter_page',{active:'home',mode:'Montrer'})
  const choisir=async(id='action_0')=>{
    const {version,revision}=await lire('lire_contexte',page)
    await lire('enregistrer_contexte',{...page,version,revision,selection:[{id}]})
  }
  await choisir()
  const proposer=async()=>lire('proposer_retouche',{cible:(await lire('lire_selection')).cible,...changements})
  return {o,lire,choisir,proposer,client}
}

test('Aperçu du bouton, rejet, application et annulation ciblée malgré une autre retouche',async t=>{
  const {o,lire,proposer}=await projet(t)
  const avant=structuredClone(o.coeur.exporter()),theme=structuredClone(o.theme)
  const a=await proposer()
  assert.equal(a.apres.texte,changements.texte)
  assert.equal(a.apres.rayon,'18px')
  assert.deepEqual(o.coeur.exporter(),avant)
  assert.deepEqual(o.theme,theme)
  await lire('decider_retouche',{proposition:a.proposition,decision:'rejeter'})
  assert.deepEqual(o.coeur.exporter(),avant)
  assert.deepEqual(o.theme,theme)
  const {proposition}=await proposer()
  const accepter=()=>lire('decider_retouche',{proposition,decision:'accepter'})
  await accepter()
  await assert.rejects(accepter())
  const bouton=async()=> (await lire('lire_surface',cible)).components[0]
  assert.equal((await bouton()).libelle,changements.texte)
  assert.equal(o.theme.styles['home/action_0'].light.radius,'18px')
  assert.equal(verifierLiens(plan.pages,await lire('lire_parcours'),plan.liens),6)
  await lire('retoucher',{...page,id:'intro',proprietes:{texte:'Une modification distincte'}})
  await lire('modifier_theme',{surfaceId:'sessions',id:'action_0',light:{radius:'3px'}})
  await lire('annuler_retouche',{proposition})
  assert.equal((await bouton()).libelle,'Choose a session')
  assert.equal(o.theme.styles['home/action_0'],undefined)
  assert.equal(o.theme.styles['sessions/action_0'].light.radius,'3px')
  assert.equal(o.coeur.lire('home').components.find(c=>c.id==='intro').texte,'Une modification distincte')
  assert.equal(verifierLiens(plan.pages,await lire('lire_parcours'),plan.liens),6)
})

test('Un bouton modifié ou supprimé, une navigation ou une sélection concurrente bloquent la publication',async t=>{
  for(const cause of ['texte','suppression','navigation','selection','style','projet']){
    const {o,lire,choisir,proposer}=await projet(t)
    const {proposition}=await proposer()
    if(cause==='texte')await lire('retoucher',{...cible,proprietes:{libelle:'Modification concurrente'}})
    if(cause==='suppression')await lire('retirer_composant',cible)
    if(cause==='navigation'){
      await lire('piloter_page',{active:'sessions'})
      await lire('piloter_page',{active:'home'})
    }
    if(cause==='selection')await choisir('titre')
    if(cause==='style')await lire('modifier_theme',{...cible,light:{radius:'9px'}})
    if(cause==='projet')o.projet.espace='autre'
    const avant=structuredClone([o.coeur.exporter(),o.theme])
    await assert.rejects(lire('decider_retouche',{proposition,decision:'accepter'}),/cible a changé/)
    assert.deepEqual([o.coeur.exporter(),o.theme],avant,cause)
  }
})

test('Une retouche ne peut pas écraser une édition ultérieure du même bouton',async t=>{
  const {lire,proposer}=await projet(t)
  const {proposition}=await proposer()
  await lire('decider_retouche',{proposition,decision:'accepter'})
  await lire('retoucher',{...cible,proprietes:{libelle:'Nouveau'}})
  await assert.rejects(lire('annuler_retouche',{proposition}))
  assert.equal((await lire('lire_surface',cible)).components[0].libelle,'Nouveau')
})

test('Les mesures du navigateur priment sur les valeurs proposées et un lot Paper invalide reste sans effet',async t=>{
  const {o,lire}=await projet(t)
  const client=paper(lire)
  const c=await client.selection()
  const texte={name:'set_text_content',arguments:JSON.stringify({updates:[{nodeId:c.cible,textContent:changements.texte}]})}
  const style=(styles,id=c.cible)=>({name:'update_styles',arguments:JSON.stringify({updates:[{nodeIds:[id],styles}]})})
  const ok={borderRadius:'18px'}
  for(const mal of [style(ok,'action_0'),style({...ok,position:'fixed'}),style({borderRadius:'1em'}),texte]){
    await assert.rejects(client.proposer(c,[texte,mal]))
    assert.equal(o.retouches.etat(),undefined)
  }
  const r=await client.proposer(c,[texte,style(ok)])
  assert.equal(r.apres.rayon,'18px')
  assert.equal(r.apres.texte,changements.texte)
  await lire('decider_retouche',{proposition:r.proposition,decision:'rejeter'})
  const nouveau=await client.selection()
  o.rendus.verifier=async()=>({defauts:[],cible:{texte:changements.texte,rayon:'0px'}})
  await assert.rejects(lire('proposer_retouche',{cible:nouveau.cible,...changements}),/navigateur/)
  assert.equal(o.retouches.etat(),undefined)
  assert.equal(o.theme.mode,'officiel')
})

test('Le graphe signale aussi bien la destination cassée que la source concernée',()=>{
  const liens=structuredClone(plan.liens)
  liens[0].destination='inconnue'
  assert.throws(()=>verifierLiens(plan.pages,liens,plan.liens),/home\/action_0 → inconnue/)
  assert.equal(verifierLiens(plan.pages,plan.liens,plan.liens),6)
})
test('Demander un aperçu du bouton ne doit pas déclencher une écriture du chat',()=>{
  assert.equal(demandeApercu('Arrondis ce bouton. Montre-moi le résultat avant de l’appliquer.'),true)
  assert.equal(demandeApercu('Prévisualise ce bouton'),true)
  assert.equal(demandeApercu('Renomme ce bouton.'),false)
})

test('Une consigne de positionnement reste une édition ordinaire',()=>{
  assert.equal(demandeApercu('Ajoute un bouton avant le formulaire'),false)
  assert.equal(demandeApercu('Propose un bouton de connexion'),false)
  assert.equal(demandeApercu('Place ce bouton avant le formulaire.'),false)
  assert.equal(demandeApercu('Ajoute une case à cocher avant de valider le formulaire.'),false)
  assert.equal(demandeApercu('Affiche un message de confirmation avant de payer.'),false)
  assert.equal(demandeApercu('Ajoute un bouton « Prévisualiser » avant le formulaire.'),false)
  assert.equal(demandeApercu('Montre un aperçu de ce bouton sur la page.'),true)
})

test('Sans sélection, avec un rayon hors limites ou une propriété inconnue, aucune proposition',async t=>{
  const {lire,o}=await projet(t)
  const {cible}=await lire('lire_selection')
  for(const mal of [{rayon:49},{position:'fixed'},{texte:'<b>texte</b>'}]){
    await assert.rejects(lire('proposer_retouche',{cible,...changements,...mal}))
    assert.equal(o.retouches.etat(),undefined)
  }
  const {revision,version}=await lire('lire_contexte',page)
  await lire('enregistrer_contexte',{...page,version,revision,selection:[]})
  await assert.rejects(lire('lire_selection'),/Sélectionnez/)
})

test('Le chat nomme la propriété refusée sans transmettre un lot partiel',async()=>{
  let appele=false
  const voie=natif(()=>{appele=true})
  for(const [args,nom] of [[{texte:'Changer',position:'fixed'},'position'],[{rayon:49},'rayon']]){
    await assert.rejects(voie.proposer({},[{name:'proposer_retouche',arguments:JSON.stringify(args)}]),e=>refusRetouche(e).includes(nom))
    assert.equal(appele,false)
  }
})

test('Une phrase de dictée peut désigner la sélection par un pronom',()=>{
  for(const phrase of ['Aperçu seulement pour ce bouton','Renomme ce bouton, montre-moi le résultat avant que je valide',
    'Arrondis ce bouton, montre-moi le résultat avant de le modifier.',
    'Montre-moi ce bouton sans appliquer les changements.',
    'Arrondis ce bouton, montre-moi le rendu avant que je confirme.',
    'Arrondis-le, montre-moi un apercu','Prévisualise-le','Change le libellé sans l’appliquer','Show me a preview'])
    assert.equal(demandeApercu(phrase),true,phrase)
  for(const phrase of ['Ajoute une page horaires sans modifier les liens','Renomme ce bouton sans changer son action',
    'Sans modifier la page, décris cette image','Déplace le bouton avant de changer son texte'])
    assert.equal(demandeApercu(phrase),false,phrase)
})

// Le faux modèle écrit dès que le chat lui présente la voie directe. On vérifie
// ainsi la garantie du serveur, indépendamment du comportement réel d’Albert.
async function conversation(t){
  const {client,o,lire,choisir}=await projet(t)
  const modele={adresse:'http://127.0.0.1:5188/v1',modele:'simulation-locale',vision:true,
    charte:()=>({png:['AA==','AA=='],verifier(){}})}
  const capturer=async()=>({data:'AA==',defauts:[],correspondance:{}})
  const chat=await llm(client,modele,{atelier:o,capturer,commandeCatalogue:commande})
  const appels=[]
  t.mock.method(globalThis,'fetch',async(url,options)=>{
    assert.equal(url,modele.adresse+'/chat/completions')
    const {tools,messages,response_format}=JSON.parse(options.body)
    const message={role:'assistant',content:'Simulation'}
    if(response_format)message.content=JSON.stringify({brief:20,charte:20,composition:14,lisibilite:14,
      coherence:9,constat:'Simulation',correction:''})
    else if(!messages.some(m=>m.role==='tool')){
      const noms=tools.map(t=>t.function.name)
      const name=noms.includes('retoucher')?'retoucher':'proposer_retouche'
      const args=name==='retoucher'?{id:cible.id,proprietes:{libelle:changements.texte}}:changements
      appels.push(name)
      message.tool_calls=[{id:'essai1',type:'function',function:{name,arguments:JSON.stringify(args)}}]
    }
    return Response.json({choices:[{message}]})
  })
  const envoyer=a=>chat.conversation({...page,cible:cible.id,...a})
  const etat=()=>structuredClone([o.coeur.exporter(),o.theme,o.projet])
  return {envoyer,appels,lire,choisir,modele,etat}
}

const renommer='Renomme-le « Choisir un atelier ».'
for(const demande of [
  'Renomme ce bouton « Choisir un atelier ». Montre-moi un aperçu avant de l’appliquer.',
  renommer+' Montre-moi un aperçu avant de l’appliquer.',
  'Renomme ce bouton « Choisir un atelier » sans rien changer pour le moment.',
  renommer+' Fais-moi voir ce que ça donnerait, sans toucher à la page.',
  'Arrondis ce bouton, peux-tu le prévisualiser ?',
  'Tu peux prévisualiser ce bouton ?',
  'J’aimerais prévisualiser le résultat.',
  'Fais une prévisualisation.',
  'Renomme ce bouton « Choisir un atelier ». Fais un aperçu.',
  'Montre-moi avant de valider.'
]){
  test(demande,async t=>{
    const {envoyer,appels,lire,etat}=await conversation(t)
    const avant=etat()
    const r=await envoyer({demande})
    assert.equal(r.modifie,false)
    assert.ok(r.proposition)
    assert.deepEqual(appels,['proposer_retouche'])
    assert.deepEqual(etat(),avant)
    assert.equal(verifierLiens(plan.pages,await lire('lire_parcours'),plan.liens),6)
  })
}

test('Un contenu nommé aperçu reste une édition. Une consigne hors limites ne part jamais au modèle.',async t=>{
  for(const phrase of ['Ajoute un aperçu de texte','Ajoute un bouton « Aperçu »','Renomme ce bouton « Aperçu »'])
    assert.equal(demandeApercu(phrase),false,phrase)
  for(const phrase of ['Arrondis-le, un aperçu svp','Arrondis-le, donne-moi un aperçu','Je veux voir l’aperçu','Un aperçu avant de continuer'])
    assert.equal(demandeApercu(phrase),true,phrase)
  const {envoyer,appels,etat}=await conversation(t)
  const avant=etat()
  for(const demande of ['montre '.repeat(32000),'Prévisualise-le'.padEnd(6001),'  ',{},null]){
    assert.equal(demandeApercu(demande),false)
    for(const apercu of [false,true]){
      const r=await envoyer({demande,apercu})
      assert.equal(r.modifie,false)
      assert.match(r.texte,/trop longue/)
    }
  }
  assert.deepEqual(appels,[])
  assert.deepEqual(etat(),avant)
})

test('Prévisualiser protège la demande même sans mot-clé. Le chat direct reste disponible.',async t=>{
  const {envoyer,appels,lire,etat}=await conversation(t)
  const {version,revision,cibleApercu}=await lire('lire_contexte',page)
  assert.equal(cibleApercu,cible.id)
  const avant=etat()
  const r=await envoyer({demande:renommer,apercu:true,contexteApercu:{espace:(await lire('lire_projet')).espace,version,revision}})
  assert.ok(r.proposition)
  assert.deepEqual(etat(),avant)
  await lire('decider_retouche',{proposition:r.proposition,decision:'rejeter'})
  assert.deepEqual(etat(),avant)
  const direct=await envoyer({demande:'Renomme ce bouton « Choisir un atelier ».'})
  assert.equal(direct.modifie,true)
  assert.deepEqual(appels,['proposer_retouche','retoucher'])
  assert.equal((await lire('lire_surface',cible)).components[0].libelle,changements.texte)
  assert.equal(verifierLiens(plan.pages,await lire('lire_parcours'),plan.liens),6)
})

test('Un aperçu refusé ne bascule jamais sur le chat direct',async t=>{
  const {envoyer,appels,lire,choisir,modele,etat}=await conversation(t)
  const {version,revision}=await lire('lire_contexte',page)
  const initial={version,revision,espace:(await lire('lire_projet')).espace}
  const verifier=async(args={})=>{
    const avant=etat()
    const r=await envoyer({demande:renommer,apercu:true,...args})
    assert.equal(r.modifie,false)
    assert.ok(!r.proposition)
    assert.deepEqual(etat(),avant)
    assert.deepEqual(appels,[])
  }
  await verifier({apercu:'true'})
  await verifier({contexteApercu:{...initial,espace:'autre'}})
  await verifier({contexteApercu:{...initial,version:version+1}})
  await choisir('titre')
  assert.equal((await lire('lire_contexte',page)).cibleApercu,undefined)
  await verifier()
  await choisir()
  await verifier({contexteApercu:initial})
  modele.vision=false
  await verifier()
})
