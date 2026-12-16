import {z} from 'zod'
import {PNG} from 'pngjs'

export const axes=[
  ['Éditoriale','Lecture progressive. Une ouverture ample puis une succession de sections en pleine largeur. Conserve une seule colonne par ligne, titre à gauche.'],
  ['Fonctionnelle','Accès direct à l’action. Une grande colonne de travail et une colonne latérale plus étroite avec action et aide. Regroupe les sections liées par colonne.'],
  ['Visuelle','Place un visuel en vedette, ou à défaut une promesse forte en tête centrée. Puis des sections côte à côte de même largeur, si possible trois.']
]
const colonne=z.object({largeur:z.coerce.number().int().min(1).max(12),blocs:z.array(z.string()).min(1),fond:z.enum(['standard','gris','bleu','beige','vert','creme']).default('standard')})
const schema=z.object({
  resume:z.string().trim().min(1).max(220),
  taille:z.enum(['normale','grande','tres-grande','geante']).default('grande'),
  alignement:z.enum(['gauche','centre']).default('gauche'),
  lignes:z.array(z.array(colonne).min(1).max(3)).min(1)
})
export function verifierPlan(objet,blocs){
  const r=schema.safeParse(objet)
  if(!r.success)throw Error('Respecte le format demandé. '+r.error.issues[0].path.join('.')+' est invalide.')
  const plan=r.data
  const restants=new Set(blocs)
  for(const ligne of plan.lignes){
    if(ligne.reduce((s,c)=>s+c.largeur,0)!==12)throw Error('Chaque ligne doit totaliser 12 unités.')
    for(const id of ligne.flatMap(c=>c.blocs))if(!restants.delete(id))throw Error('Bloc inconnu ou répété. '+id.slice(0,81))
  }
  if(restants.size)throw Error('Blocs à réintégrer. '+[...restants].join(', '))
  return plan
}

// Une ligne graphique peut être transférée sans dupliquer les éléments de la page.
export function combiner(base,source,index){
  const ligne=source.lignes[index]
  if(!ligne)throw Error('Ligne absente.')
  const pris=new Set(ligne.flatMap(c=>c.blocs))
  const lignes=[]
  let place=false
  for(const ancienne of base.lignes){
    const reste=ancienne.map(c=>({...c,blocs:c.blocs.filter(id=>!pris.has(id))})).filter(c=>c.blocs.length)
    if(!place&&ancienne.some(c=>c.blocs.some(id=>pris.has(id)))){
      lignes.push(ligne)
      place=true
    }
    if(reste.length){
      reste[0].largeur+=12-reste.reduce((s,c)=>s+c.largeur,0)
      lignes.push(reste)
    }
  }
  return {...base,lignes,resume:'Disposition combinée à partir des deux versions.'}
}

// Empreinte du rendu réel, par zones, indépendante de la compression PNG.
export function empreinte(data){
  const {width,height,data:p}=PNG.sync.read(Buffer.from(data,'base64'))
  const zones=new Uint8Array(32*48)
  for(let y=0;y<48;y++)for(let x=0;x<32;x++){
    let somme=0,n=0
    for(let i=Math.floor(y*height/48);i<(y+1)*height/48;i+=2)
      for(let j=Math.floor(x*width/32);j<(x+1)*width/32;j+=2){
        const k=4*(i*width+j)
        somme+=p[k]+p[k+1]+p[k+2];n+=3
      }
    zones[y*32+x]=somme/n
  }
  return zones
}
export function ressemblent(a,b){
  const structure=p=>JSON.stringify(p.lignes.map(l=>l.map(c=>[c.largeur,c.blocs])))
  const ecart=a.pixels.reduce((s,v,i)=>s+Math.abs(v-b.pixels[i]),0)/a.pixels.length
  return ecart<1.6||structure(a.plan)===structure(b.plan)
}

// Les contraintes du dessin et les demandes explicites priment sur la recherche de contraste.
export function direction(k,demande,references,blocs){
  const libre=references.length||/croquis|esquisse|colonne|grille|disposition|côte à côte/i.test(demande)||blocs.length<4
  if(libre)return {texte:'Respecte le dessin et la disposition demandée en priorité. Varie seulement les choix libres de hiérarchie et de rythme. '+({
    A:'Privilégie la lecture.',B:'Facilite l’accès aux actions.',C:'Fais ressortir la hiérarchie visuelle.'
  })[k]}
  const texte=axes['ABC'.indexOf(k)][1]
  const geometrie={
    A:['Une seule colonne par ligne.',l=>l.length===1],
    B:['Au moins une ligne avec deux colonnes de largeurs différentes pour rapprocher contenu et action.',l=>l.length===2&&l[0].largeur!==l[1].largeur],
    C:['Au moins une ligne avec deux ou trois colonnes de même largeur pour comparer les sections.',l=>l.length>=2&&l.every(c=>c.largeur===l[0].largeur)]
  }[k]
  const [regle,accepte]=geometrie
  return {texte:texte+' '+regle,ecart:plan=>(k==='A'?plan.lignes.every(accepte):plan.lignes.some(accepte))?'':regle}
}
