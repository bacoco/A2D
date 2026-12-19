import assert from 'node:assert/strict'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {avecServeur} from './client-mcp.mjs'
import plan from '../../examples/ink-club.json' with {type:'json'}

const noms=['Voir les séances','S’inscrire','Mon billet']
const actions=noms.map((libelle,i)=>({id:'ouvrir_'+i,component:'Bouton',libelle,action:{event:{name:'ouvrir_'+i}}}))
plan.pages[0].composants=[
  {id:'root',component:'Page',enfants:['titre','actions','photo']},
  {id:'titre',component:'Titre',niveau:1,texte:'Mon atelier'},
  {id:'actions',component:'GroupeBoutons',enfants:actions.map(c=>c.id)},...actions,
  {id:'photo',component:'ContenuMedias',source:'/assets/wave.jpg',alternative:'La vague'}
]
const autres=plan.liens.slice(1)
const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH,chromiumSandbox:true})
try{
  await avecServeur(async({appel,url})=>{
    await appel('valider_plan',{...plan,liens:autres})
    await appel('piloter_page',{active:'home',mode:'Utiliser'})
    const p=await chrome.newPage({viewport:{width:1456,height:948}})
    p.setDefaultTimeout(10500)
    const photo=nom=>process.env.SHAPE_MEDIA&&p.screenshot({path:join(process.env.SHAPE_MEDIA,nom+'.png')})
    const a=p.frameLocator('iframe[title="Maquette"]')
    const pages=a.locator('.canevas article')
    const mode=a.getByRole('button',{name:'Liens',exact:true})
    const point=id=>pages.first().locator('[data-element="'+id+'"]')
    await p.goto(url+'?canevas')
    await pages.first().frameLocator('iframe').locator('button[data-enfant]').first().waitFor()
    await mode.click()
    await a.getByRole('button',{name:'Liens',pressed:true}).waitFor()
    await p.waitForTimeout(500)
    await photo('objets')
    assert.equal(await pages.locator('.tirer-lien').count(),0,'La poignée de page subsiste')
    const glisser=async(id,i)=>{
      const origine=point(id)
      await origine.locator('i').hover()
      const cible=await pages.nth(i).boundingBox()
      await p.mouse.down()
      await p.mouse.move(cible.x+cible.width/2,cible.y+cible.height/2,{steps:10})
      await a.locator('.fleche-glissee path').waitFor({state:'attached'})
      await p.mouse.up()
      await a.getByRole('status').filter({hasText:/Lien enregistré/}).first().waitFor()
      await a.locator('.liaisons>path[data-element="'+id+'"]').waitFor({state:'attached'})
      assert.equal(await a.locator('.liaisons>path[data-actif=true]').count(),1)
    }
    const attendus=[...autres]
    for(const [i,c] of actions.entries()){
      const el=pages.first().frameLocator('iframe').locator('button[data-enfant="'+c.id+'"]')
      const r=await el.boundingBox(),dot=await point(c.id).locator('i').boundingBox()
      assert(Math.abs(dot.x+dot.width/2-r.x-r.width)<12&&Math.abs(dot.y+dot.height/2-r.y-r.height/2)<8)
      await glisser(c.id,i+1)
      attendus.push({source:'home',element:c.id,destination:plan.pages[i+1].id})
      assert.deepEqual((await appel('lire_projet')).liens,attendus)
    }
    console.log('Trois points sur trois boutons groupés. Trois dépôts distincts et cinq autres destinations conservées.')
    await photo('troisieme')
    await p.keyboard.press('Escape')
    await a.locator('.liaisons>path').nth(7).waitFor({state:'attached'})
    await photo('tous')
    const fil=id=>a.locator('.liaisons>path[data-element="'+id+'"]')
    const fin=a.locator('.arrivee-lien[data-element=ouvrir_2]')
    const origine=await p.locator('iframe[title="Maquette"]').boundingBox()
    const [x,y]=await fil('ouvrir_2').evaluate(el=>{
      const pos=el.getPointAtLength(el.getTotalLength()*.58).matrixTransform(el.getScreenCTM())
      return [pos.x,pos.y]
    })
    await p.mouse.click(origine.x+x,origine.y+y)
    assert.equal(await fil('ouvrir_2').getAttribute('data-actif'),'true')
    assert.equal(await fil('ouvrir_2').evaluate(el=>getComputedStyle(el).opacity),'1')
    assert(Number(await fil('ouvrir_1').evaluate(el=>getComputedStyle(el).opacity))<.3)
    await fin.dragTo(pages.nth(2))
    await a.locator('.arrivee-lien[data-element=ouvrir_2][title*="Sign up"]').waitFor()
    assert.deepEqual((await appel('lire_projet')).liens,[...attendus.slice(0,-1),{...attendus.at(-1),destination:'signup'}])
    await fin.click()
    await p.keyboard.press('Delete')
    await fin.waitFor({state:'detached'})
    assert.deepEqual((await appel('lire_projet')).liens,attendus.slice(0,-1))
    await glisser('ouvrir_2',3)
    assert.deepEqual((await appel('lire_projet')).liens,attendus)
    console.log('Clic sur le trait, surbrillance, déplacement du point d’arrivée, suppression au clavier et reconnexion vérifiés.')
    await mode.click()
    for(const [i,c] of actions.entries()){
      await pages.first().getByRole('button',{name:/Afficher dans/}).click()
      await a.locator('.scene button[data-enfant="'+c.id+'"]').first().click()
      const active=plan.pages[i+1].id
      await a.locator('.scene [data-surface="'+active+'"] main').first().waitFor()
      assert.equal((await appel('lire_projet')).active,active)
      await a.getByRole('button',{name:/Retour au canevas/}).click()
    }
    console.log('Dans la maquette, les trois boutons ouvrent respectivement Sessions, Sign up et Confirmation.')
    await mode.click()
    await glisser('titre',2)
    assert.deepEqual((await appel('lire_projet')).liens,[...attendus,{source:'home',element:'titre',destination:'signup'}])
    await mode.click()
    await pages.first().getByRole('button',{name:/Afficher dans/}).click()
    await a.locator('.scene [data-noeud="titre"] h1').first().click()
    await a.locator('.scene [data-surface="signup"] main').first().waitFor()
    console.log('Le titre de la maquette peut aussi ouvrir sa propre destination.')
  },{env:{A2UI_BASE_PATH:process.env.A2UI_BASE_PATH??'/shape/',A2UI_PUBLIC_ORIGIN:'https://shape.example.invalid'}})
}finally{await chrome.close()}
