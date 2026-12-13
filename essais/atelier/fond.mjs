import {essai} from './local.mjs'
import {dicter} from './dicter.mjs'
import {suivi} from '../../catalogues/dsfr/exemples.mjs'
import assert from 'node:assert/strict'
const {ALBERT_API_KEY}=process.env
delete process.env.ALBERT_API_KEY
const voix=process.argv.includes('--voix')
await essai(async({ab,url,appel})=>{
  await appel('creer_surface',{composants:suivi})
  await ab('open',url+'/?editeur&duo')
  await ab('wait','main h1')
  const couleur=()=>ab('eval','getComputedStyle(document.querySelector("[data-noeud=root]")).backgroundColor')
  const avant=await couleur()
  console.log('Fond initial',avant)
  if(voix){
    const p=await dicter({ab,url,appel},'Couleur du fond en couleur crème.')
    assert.equal(p.interpretation.question,'')
  }else{
    await appel('retoucher',{id:'root',proprietes:{fond:'creme'}})
  }
  await ab('wait','450')
  console.log('Fond demandé',await couleur())
  assert.equal(await couleur(),'"rgb(251, 246, 237)"')
  assert.equal((await appel('lire_surface')).components.find(c=>c.id==='root').fond,'creme')
  if(process.env.A2UI_CAPTURES)await ab('screenshot',process.cwd()+'/essais/atelier/fond.png')
  await appel('annuler')
  await ab('wait','400')
  assert.equal(await couleur(),avant)
  console.log('Annulation vérifiée.')
  await appel('enregistrer_contexte',{...await appel('lire_contexte'),selection:[{id:'titre'}]})
  if(voix){
    await ab('tab','t1')
    await ab('fill','textarea','Passe le fond de la page en bleu, renomme le titre « Mes justificatifs » et ajoute un paragraphe « Merci pour votre envoi » en bas de page.')
    await ab('click','.conversation form button')
    for(let i=0;i<100&&await ab('get','count','.assistant')==='0';i++)await ab('wait','1000')
    console.log(await ab('get','text','.assistant'))
    await ab('tab','t2')
  }else{
    await appel('composer',{operations:[
      {operation:'retoucher',id:'root',proprietes:{fond:'bleu'}},
      {operation:'retoucher',id:'titre',proprietes:{texte:'Mes justificatifs'}},
      {operation:'ajouter_composant',component:'Texte',proprietes:{texte:'Merci pour votre envoi'}}
    ]})
  }
  await ab('wait','450')
  const {components}=await appel('lire_surface')
  const root=components.find(c=>c.id==='root')
  console.log(root.fond,await couleur(),await ab('get','text','main h1'),components.length)
  assert.equal(root.fond,'bleu')
  assert.equal(await couleur(),'\"rgb(245, 245, 254)\"')
  assert.equal(await ab('get','text','main h1'),'Mes justificatifs')
  assert.match(await ab('get','text','[data-noeud='+root.enfants.at(-1)+']'),/Merci pour votre envoi/)
  assert.equal(components.length,suivi.length+1)
  await appel('annuler')
  assert.deepEqual((await appel('lire_surface')).components,suivi)
  console.log('Trois changements annulés ensemble.')
  await appel('composer',{operations:['alerte','valider'].map(id=>({operation:'retoucher',id,proprietes:{fond:'creme'}}))})
  await ab('wait','400')
  for(const s of ['[data-noeud=alerte] .fr-callout','[data-noeud=valider] button']){
    const fond=await ab('eval','getComputedStyle(document.querySelector("'+s+'")).backgroundColor')
    console.log(s,fond)
    assert.equal(fond,'"rgb(251, 246, 237)"')
  }
  assert.equal(await couleur(),avant)
  const version=(await appel('versions')).at(-1).numero
  const p=await appel('proposer_modifications',{version,operations:[{operation:'retirer_composant',id:'valider'}]})
  assert.deepEqual(p.ecarts.filter(e=>!e.apres).map(e=>e.avant.id),['valider'])
  await ab('wait','.decisions summary')
  await ab('click','.decisions summary')
  assert.match(await ab('get','text','.decisions'),/Retrait · valider/)
  const choix={version,proposition:p.proposition,indices:[0]}
  const r=await appel('appliquer_modifications',choix)
  await ab('wait','450')
  assert.equal(await ab('get','count','[data-noeud=valider] button'),'0')
  await appel('annuler_modifications',{...choix,version:r.version})
  await ab('wait','[data-noeud=valider] button')
  console.log('Retrait annoncé, bouton retiré puis rétabli.')
  const initial=(await appel('lire_surface')).components
  const lot=await appel('proposer_modifications',{version:(await appel('versions')).at(-1).numero,
    operations:['principal','aide'].map(id=>({operation:'retoucher',id,proprietes:{largeur:6}}))})
  await appel('appliquer_modifications',{version:lot.version,proposition:lot.proposition,indices:[0,1]})
  await ab('wait','.decisions .annuler-lot')
  assert.deepEqual((await appel('lire_surface')).components.filter(c=>c.component==='Colonne').map(c=>c.largeur),[6,6])
  await ab('click','.decisions .annuler-lot')
  await ab('wait','450')
  assert.deepEqual((await appel('lire_surface')).components,initial)
  console.log('Deux largeurs liées annulées ensemble dans le panneau.')
},{ALBERT_API_KEY},voix)
