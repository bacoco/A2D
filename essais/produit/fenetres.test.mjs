import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {JSDOM} from 'jsdom'

const html=readFileSync(new URL('../../packages/editeur/duo.html',import.meta.url),'utf8')
function atelier(t,refus=[]){
  const appels=[]
  const {window}=new JSDOM(html,{url:'https://exemple.fr/outils/forme/',runScripts:'dangerously',beforeParse(w){
    Object.defineProperties(w.screen,{availWidth:{value:1512},availHeight:{value:920}})
    w.open=(url,nom,options)=>{
      const fenetre={nom,options,closed:false,focus(){},close(){this.closed=true},location:{href:'about:blank',replace(u){this.href=u}}}
      appels.push(fenetre)
      return refus.includes(appels.length)?null:fenetre
    }
  }})
  t.after(()=>window.close())
  const doc=window.document
  const bouton=doc.querySelector('#ouvrir')
  assert.ok(bouton,'Commande d’ouverture absente')
  return {appels,doc,bouton,window}
}

test('Deux fenêtres distinctes reprennent le chemin du site et libèrent les vues intégrées',t=>{
  const {appels,doc,bouton}=atelier(t)
  assert.equal(appels.length,0)
  bouton.click()
  assert.equal(appels.length,2)
  const [micro,page]=appels
  assert.notEqual(micro.nom,page.nom)
  for(const [f,vue] of [[micro,'voix'],[page,'editeur']]){
    assert.equal(f.location.href,'https://exemple.fr/outils/forme/?'+vue+'&duo&surface=maquette')
    for(const option of ['popup=yes','menubar=no','toolbar=no'])assert.ok(f.options.includes(option))
  }
  assert.equal(doc.querySelectorAll('iframe').length,0)
  bouton.click()
  assert.equal(appels.length,2)
  assert.equal(doc.querySelector('#reunir').hidden,false)
})

test('Un refus laisse l’atelier disponible et le second clic ouvre uniquement la fenêtre manquante',t=>{
  const {appels,doc,bouton}=atelier(t,[1,3])
  bouton.click()
  assert.equal(appels.length,1)
  assert.equal(doc.querySelectorAll('iframe').length,2)
  assert.match(doc.querySelector('[role=status]').textContent,/bloqu/i)
  bouton.click()
  assert.equal(appels.length,3)
  assert.match(bouton.textContent,/maquette/i)
  bouton.click()
  assert.equal(appels.length,4)
  assert.equal(appels[2].nom,appels[3].nom)
  assert.equal(appels[1].closed,false)
})

test('Détacher, réduire et ancrer conservent la même télécommande dans la même fenêtre',t=>{
  const {appels,doc,window}=atelier(t)
  const cadre=doc.querySelector('iframe[title="Télécommande"]')
  const original=cadre.contentWindow
  doc.querySelector('#detacher').click()
  assert.equal(doc.querySelector('[role=dialog] iframe'),cadre)
  doc.querySelector('#reduire').click()
  assert(doc.querySelector('#panneau').classList.contains('reduit'))
  doc.querySelector('#restaurer').click()
  assert(!doc.querySelector('#panneau').classList.contains('reduit'))
  window.dispatchEvent(new window.KeyboardEvent('keydown',{key:'Escape'}))
  assert.equal(doc.querySelector('[role=dialog]'),null)
  assert.equal(doc.querySelector('iframe[title="Télécommande"]').contentWindow,original)
  assert.equal(appels.length,0)
})

test('Une prise active interdit de séparer les fenêtres mais autorise la télécommande flottante',t=>{
  const {appels,doc,bouton}=atelier(t)
  const micro=doc.querySelector('iframe[title="Télécommande"]').contentDocument
  micro.open()
  micro.write('<button class="micro-fixe" aria-pressed="true"></button>')
  micro.close()
  bouton.click()
  assert.equal(appels.length,0)
  assert.match(doc.querySelector('[role=status]').textContent,/prise/)
  doc.querySelector('#detacher').click()
  assert.equal(doc.querySelector('[role=dialog] iframe').contentDocument,micro)
  doc.querySelector('#ancrer').click()
  assert.equal(doc.querySelector('[role=status]').textContent,'')
})

test('Le plein écran conserve le panneau détachable et permet de quitter avec le même bouton',async t=>{
  const {doc}=atelier(t)
  let actif=false
  Object.defineProperty(doc,'fullscreenElement',{get:()=>actif?doc.documentElement:null})
  doc.documentElement.requestFullscreen=async()=>{actif=true}
  doc.exitFullscreen=async()=>{actif=false}
  const plein=doc.querySelector('#plein')
  await plein.onclick()
  assert.equal(actif,true)
  doc.querySelector('#detacher').click()
  assert(doc.querySelector('[role=dialog]'))
  doc.querySelector('#ancrer').click()
  await plein.onclick()
  assert.equal(actif,false)
})

test('Le séparateur règle la largeur au clavier, la mémorise et revient à la largeur initiale',t=>{
  const {doc,window}=atelier(t)
  const barre=doc.querySelector('[role=separator]')
  assert.ok(barre)
  assert.equal(barre.getAttribute('aria-orientation'),'vertical')
  const largeur=()=>Number(barre.getAttribute('aria-valuenow'))
  const initiale=largeur()
  const touche=key=>barre.dispatchEvent(new window.KeyboardEvent('keydown',{key}))
  touche('ArrowLeft')
  assert.equal(largeur(),initiale+24)
  assert.equal(Number(window.localStorage.getItem('shape-largeur-telecommande')),largeur())
  touche('Home')
  assert.equal(largeur(),Number(barre.getAttribute('aria-valuemin')))
  touche('End')
  assert.equal(largeur(),Number(barre.getAttribute('aria-valuemax')))
  barre.dispatchEvent(new window.MouseEvent('dblclick'))
  assert.equal(largeur(),initiale)
  assert.equal(window.localStorage.getItem('shape-largeur-telecommande'),null)
})

test('Un glissement du séparateur redimensionne les panneaux sans recharger les vues',t=>{
  const {doc,window}=atelier(t)
  const barre=doc.querySelector('[role=separator]')
  assert.ok(barre)
  const vues=Array.from(doc.querySelectorAll('iframe'),f=>f.contentWindow)
  barre.setPointerCapture=()=>{}
  const pointer=(type,clientX)=>barre.dispatchEvent(new window.MouseEvent(type,{clientX}))
  const avant=Number(barre.getAttribute('aria-valuenow'))
  pointer('pointerdown',600)
  pointer('pointermove',500)
  pointer('pointerup',500)
  assert.equal(Number(barre.getAttribute('aria-valuenow')),avant+100)
  assert.deepEqual(Array.from(doc.querySelectorAll('iframe'),f=>f.contentWindow),vues)
})
