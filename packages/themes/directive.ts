import noms from './noms.json'

const normaliser=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().replace(/[.!]+$/,'')
export function directiveTheme(phrase:string,nomModele?:string){
  const s=normaliser(phrase)
  if(nomModele&&s.endsWith(' '+normaliser(nomModele))&&
    /^(?:(?:reviens|retour|revenir|repasse) (?:au |a la )?|(?:retablis|remets|applique|restaure) (?:le |la )?)?(?:palette|theme|design|style)(?: (?:de base|par defaut|d.origine))?(?: du template)?$/.test(s.slice(0,-nomModele.length-1)))
    return {outil:'restaurer_theme',args:{complet:true}}
  if(nomModele&&['remets le ','retablis le ','reviens au '].some(debut=>s===debut+normaliser(nomModele)+' original'))
    return {outil:'restaurer_theme',args:{complet:true}}
  const cadre=/\b(theme|palette|style|tweakcn)\b/.test(s)
  if(cadre&&/\b(origine|officiel|defaut)\b/.test(s))return {outil:'restaurer_theme',args:{complet:true}}
  const aspect=s.match(/\b(?:theme|mode) (sombre|nuit|jour|clair|auto)\b/)?.[1]
  const palette=cadre&&Object.entries(noms).find(([,nom])=>s.endsWith(normaliser(nom)))?.[0]
  if(palette)return {outil:'modifier_theme',args:{palette}}
  if(aspect&&!/bouton|ajout|cree/.test(s))return {outil:'modifier_theme',args:{aspect:aspect==='auto'?'system':/sombre|nuit/.test(aspect)?'dark':'light'}}
  if(/toutes les pages|tout le projet|fond global/.test(s)&&/\bfond\b/.test(s)){
    const mot=s.match(/#[a-f0-9]{6}\b|\b(creme|blanc|beige|jaune|rose|bleu|vert)\b/)?.[0]
    const fonds:Record<string,string>={creme:'#fff5df',blanc:'#ffffff',beige:'#f5f0e5',jaune:'#fff29e',rose:'#ffe5ef',bleu:'#deecff',vert:'#def5e3'}
    if(mot)return {outil:'modifier_theme',args:{light:{background:fonds[mot]??mot},aspect:'light'}}
  }
  if(cadre&&/propose|montre|ouvre|affiche/.test(s))return {outil:'',args:{}}
}
