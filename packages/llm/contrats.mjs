// Le modèle reçoit le vocabulaire complet. Le MCP garde les schémas originaux pour la validation.
function type(s){
  if(s.$ref)return s.$ref.split('/').at(-1)
  if(s.oneOf)return s.oneOf.map(type).join('|')
  if(s.enum)return s.enum.map(v=>JSON.stringify(v)).join('|')
  if(Object.hasOwn(s,'const'))return JSON.stringify(s.const)
  let t=s.type
  if(s.type==='object')t='{'+(s.properties?champs(s):s.additionalProperties?'clé:'+type(s.additionalProperties):'')+'}'
  if(s.type==='array')t='['+type(s.items)+']'
  for(const k of ['minimum','exclusiveMinimum','maximum','minLength','minItems','maxItems','pattern'])
    if(s[k]!==undefined)t+=' '+k+'='+s[k]
  return t
}

function champs(s,exclus=[]){
  return Object.entries(s.properties).filter(([k])=>!exclus.includes(k))
    .map(([k,v])=>k+(s.required?.includes(k)?'':'?')+':'+type(v)).join(', ')
}

export function contrats(components){
  const liste=Object.entries(components)
  if(!liste.length)return ''
  const schemas=liste.map(([,c])=>c.allOf?.at(-1)??c)
  const premier=schemas[0]
  const communs=Object.keys(premier.properties).filter(k=>k!=='component'&&schemas.every(s=>
    JSON.stringify(s.properties[k])===JSON.stringify(premier.properties[k])&&!!s.required?.includes(k)===!!premier.required?.includes(k)))
  const lignes=liste.map(([nom,c],i)=>[
    nom+' {'+champs(schemas[i],['component',...communs])+'}',c.description,
    c.allowedParents&&'parents permis '+c.allowedParents.join(','),
    c.allowedChildren&&'enfants permis '+c.allowedChildren.join(',')
  ].filter(Boolean).join(' '))
  return ['Chaque objet exige id (unique) et component (nom en début de ligne). ? indique un champ facultatif, | une alternative, [] un tableau. ComponentId désigne un identifiant. Pour les valeurs dynamiques, préfère les valeurs littérales et conserve les liaisons existantes.',
    'Champs partagés : '+champs(premier,Object.keys(premier.properties).filter(k=>!communs.includes(k))),...lignes].join('\n')
}
