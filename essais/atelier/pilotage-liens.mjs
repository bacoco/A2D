import assert from 'node:assert/strict'
import {join} from 'node:path'
import {chromium} from 'playwright-core'
import {avecServeur} from './client-mcp.mjs'
import plan from '../../examples/ink-club.json' with {type:'json'}

const noms=['Retour à l’accueil','S’inscrire','Mon billet']
const actions=noms.map((libelle,i)=>({id:'ouvrir_'+i,component:'Bouton',libelle,action:{event:{name:'ouvrir_'+i}}}))
plan.pages[0].composants=[
  {id:'root',component:'Page',enfants:['titre','actions','photo']},
  {id:'titre',component:'Titre',niveau:1,texte:'Mon atelier'},
  {id:'actions',component:'GroupeBoutons',enfants:actions.map(c=>c.id)},...actions,
  {id:'photo',component:'ContenuMedias',source:'/assets/wave.jpg',alternative:'La vague'}
]


const initial=actions.slice(0,2).map((c,i)=>({source:'home',element:c.id,destination:plan.pages[i+1].id}))
const lien=destination=>({source:'home',element:'ouvrir_2',destination})
const verifier=async(appel,destination)=>{
  const {liens}=await appel('lire_projet')
  assert.deepEqual(liens,destination?[...initial,lien(destination)]:initial)
  assert.deepEqual((await appel('lire_canevas')).liens,liens)
}
await avecServeur(async({appel,outils})=>{
  await appel('valider_plan',{...plan,liens:initial})
  assert((await appel('lire_surface',{surfaceId:'home'})).components.some(c=>c.id==='ouvrir_2'))
  for(const destination of ['confirmation','signup','']){
    const {revision,liens}=await appel('lire_projet')
    const garder=liens.filter(l=>l.source!=='home'||l.element!=='ouvrir_2')
    await appel('valider_plan',{revision,pages:[],liens:destination?[...garder,lien(destination)]:garder})
    await verifier(appel,destination)
  }
  console.log('Serveur MCP seul,',outils.length,'outils. Création, changement de destination et suppression vérifiés sans navigateur.')
},{seul:true})

const chrome=await chromium.launch({executablePath:process.env.CHROME_PATH,chromiumSandbox:true})
try{
  await avecServeur(async({appel,url})=>{
    await appel('valider_plan',{...plan,liens:initial})
    await appel('piloter_page',{active:'home',mode:'Utiliser'})
    const p=await chrome.newPage({viewport:{width:1456,height:948}})
    p.setDefaultTimeout(10500)
    const photo=nom=>process.env.SHAPE_MEDIA&&p.screenshot({path:join(process.env.SHAPE_MEDIA,nom+'.png')})
    const a=p.frameLocator('iframe[title="Maquette"]')

    const b=p.frameLocator('iframe[title="Télécommande"]')
    const chat=b.locator('.conversation textarea').first()
    const fil=a.locator('.liaisons>path[data-element=ouvrir_2]')
    const envoyer=async(texte,reponse)=>{
      const reponses=b.getByText(reponse,{exact:false})
      const avant=await reponses.count()
      await chat.fill(texte)
      await chat.press('Enter')
      await reponses.nth(avant).waitFor()
    }
    await p.goto(url)
    await a.getByRole('button',{name:/Continuer/}).first().click()
    await envoyer('Désactive le mode Liens','Mode Liens désactivé')
    await p.waitForTimeout(250)
    assert.equal(await a.locator('.canevas').count(),0)
    await envoyer('Active le mode Liens','Mode Liens activé')
    await a.locator('.liaisons>path').nth(1).waitFor({state:'attached'})
    await envoyer('Relie le bouton Mon billet de la page Ink Club à la page Confirmation','ouvre « Confirmation »')
    await fil.waitFor({state:'attached'})
    await verifier(appel,'confirmation')
    await photo('conversation')
    await envoyer('Déplace le lien du bouton « Mon billet » de la page « Ink Club » vers « Sign up »','ouvre « Sign up »')
    await verifier(appel,'signup')
    await a.locator('.arrivee-lien[data-element=ouvrir_2][title*="Sign up"]').waitFor()
    await envoyer('Supprime le lien du bouton Mon billet de la page Ink Club','Lien supprimé')
    await verifier(appel,'')
    await fil.waitFor({state:'detached'})
    console.log('Chat de la télécommande. Création, déplacement et suppression visibles sur le canevas et relus par MCP.')
    const surfaceId=await p.locator('iframe[title="Télécommande"]').evaluate(f=>new URL(f.src).searchParams.get('surface'))
    const remote=(action,valeur)=>appel('commander_telecommande',{surfaceId,action,valeur})
    await remote('saisir','Relie le bouton ouvrir_2 de la page home à la page sessions')
    await remote('envoyer')
    await fil.waitFor({state:'attached'})
    await verifier(appel,'sessions')
    const {revision}=await appel('lire_projet')
    await appel('valider_plan',{revision,pages:[],liens:[...initial,lien('confirmation')]})
    await a.locator('.arrivee-lien[data-element=ouvrir_2][title*="Confirmation"]').waitFor()
    console.log('MCP → télécommande → canevas puis MCP direct → canevas ouvert, sans rechargement.')
    await appel('valider_plan',{revision:revision+1,liens:[...initial,lien('confirmation')],pages:[{id:'double',nom:'Confirmation',copie:'confirmation'}]})
    await envoyer('Relie le bouton Mon billet à la page Confirmation','Plusieurs résultats')
    await envoyer('Relie le bouton Mon billet à la page Inconnue','Je ne trouve pas la page')
    assert.equal((await appel('lire_projet')).revision,revision+2)
    await verifier(appel,'confirmation')
    console.log('Homonymes et page introuvable refusés, révision et liens intacts.')
    await envoyer('Supprime le lien du bouton Retour à l’accueil','Lien supprimé pour « Retour à l’accueil »')
    assert.deepEqual((await appel('lire_projet')).liens,[initial[1],lien('confirmation')])
    await envoyer('Relie le bouton « Retour à l’accueil » de la page Ink Club à la page Sessions','ouvre « Sessions »')
    assert.deepEqual((await appel('lire_projet')).liens,[initial[1],lien('confirmation'),initial[0]])
    console.log('Libellé contenant « à » accepté. Désactiver le mode depuis une maquette laisse la maquette ouverte.')
    await envoyer('Désactive le mode Liens','Mode Liens désactivé')
    await a.locator('.fils').waitFor({state:'detached'})
  },{env:{A2UI_BASE_PATH:process.env.A2UI_BASE_PATH??'/shape/',A2UI_PUBLIC_ORIGIN:'https://shape.example.invalid'}})
}finally{await chrome.close()}
