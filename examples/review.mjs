// Run from the repository root with a local Shape session open.
import {Client} from '@modelcontextprotocol/sdk/client/index.js'
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import {pathToFileURL} from 'node:url'

const button=(libelle)=>({id:'next',component:'Bouton',libelle,action:{event:{name:'next'}}})
function screen(id,nom,step,title,intro,heading,body,aside,note,label){
  return {id,nom,composants:[
    {id:'root',component:'Page',enfants:['step','title','intro','columns']},
    {id:'step',component:'Texte',texte:'DESIGN REVIEW     /     '+step+' OF 03'},
    {id:'title',component:'Titre',niveau:1,texte:title},
    {id:'intro',component:'Texte',taille:'chapeau',texte:intro},
    {id:'columns',component:'Grille',enfants:['left','right']},
    {id:'left',component:'Colonne',largeur:7,enfants:['heading','body','next']},
    {id:'heading',component:'Titre',niveau:2,texte:heading},
    {id:'body',component:'Texte',texte:body},
    button(label),
    {id:'right',component:'Colonne',largeur:5,enfants:['tip']},
    {id:'tip',component:'MiseEnAvant',titre:aside,texte:note}
  ]}
}
export const pages=[
  screen('review_start','Brief','01','Run a design review','Take one journey through your prototype, from the first click to the last.',
    'Pick a task','Choose something a visitor should be able to do. Write down what success looks like before you start.','Keep it focused','Review one flow at a time. Leave the other screens for the next round.','Start review'),
  screen('review_check','Walkthrough','02','Follow the first click','Try the task without explaining the interface to the person testing it.',
    'Watch for hesitation','Where do they pause, go back or ask for help? Note the exact words on the button they expected to use.','Ask one question','What did you expect to happen when you clicked?','Finish review'),
  screen('review_finish','Next steps','03','Choose one change','Start with the first place the person got stuck.',
    'Try it again','Change the label or move the action. Run the same task again and compare the two attempts.','Close the loop','Share what changed and why with the rest of the team.','Review again')
]
export async function publish(call){
  const before=await call('lire_projet')
  if(before.pages.some(p=>pages.some(x=>x.id===p.id)))throw Error('Review pages already exist. Use a fresh session.')
  const liens=pages.map(({id},i)=>({source:id,element:'next',destination:pages[(i+1)%pages.length].id}))
  const result=await call('valider_plan',{pages,liens:[...before.liens,...liens],revision:before.revision})
  await call('piloter_page',{active:pages[0].id,mode:'Utiliser'})
  return result
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  const client=new Client({name:'shape-review',version:'1.0.0'})
  const url=new URL('/mcp','http://127.0.0.1:'+Number(process.env.A2UI_PORT||5310))
  await client.connect(new StreamableHTTPClientTransport(url))
  try{
    await publish(async(name,args={})=>{
      const r=await client.callTool({name,arguments:args})
      if(r.isError)throw Error(r.content[0].text)
      return JSON.parse(r.content[0].text)
    })
    console.log('Open the Shape preview and click Start review.')
  }finally{await client.close()}
}
