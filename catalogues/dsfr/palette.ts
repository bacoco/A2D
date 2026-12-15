// Chaque dossier de gabarits/ fournit un choix du menu « Cadre du projet ».
const fiches=import.meta.glob<{nom:string,ordre:number,description?:string}>('./gabarits/*/gabarit.json',{eager:true,import:'default'})
const gabarits=Object.entries(fiches).map(([f,g])=>({cle:f.split('/')[2],nom:g.nom,description:g.description,ordre:g.ordre})).sort((a,b)=>a.ordre-b.ordre).map(({ordre,...g})=>g)
export const palette={nom:'DSFR',police:'Marianne',gabarits,light:{primary:'#000091','primary-foreground':'#ffffff',background:'#ffffff',foreground:'#3a3a3a',secondary:'#eeeeee',accent:'#e3e3fd',border:'#dddddd',destructive:'#ce0500',card:'#ffffff'},
  dark:{primary:'#8585f6','primary-foreground':'#000091',background:'#161616',foreground:'#cecece',secondary:'#242424',accent:'#272747',border:'#3a3a3a',destructive:'#ff5655',card:'#242424'}
}
