import {graduation,nombre} from './niveaux.mjs'

type Etat={niveaux:number[],active:boolean}

export function Roue({niveaux,active}:Etat){
  const force=active?niveaux[0]??0:0
  const largeur=active?4:3.5
  return <svg viewBox="-240 -240 480 480" aria-hidden="true" fill="currentColor">
    <defs>
      <linearGradient id="relief" x2="0" y2="1">
        <stop stopColor="white" stopOpacity=".32"/>
        <stop offset=".46" stopColor="white" stopOpacity="0"/>
        <stop offset="1" stopColor="black" stopOpacity=".18"/>
      </linearGradient>
      <radialGradient id="halo">
        <stop stopColor="currentColor"/>
        <stop offset="1" stopColor="currentColor" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <circle r={255*(.66+.16*force)} fill="url(#halo)" opacity={.12+.55*force}/>
    <g className="onde" opacity={active?1:.7}>
      {Array.from({length:nombre},(_,i)=>{
        const {hauteur,opacite}=graduation(i,niveaux[i]??0,active)
        return <rect key={i} x={-largeur/2} y={-157.5-hauteur} rx={largeur/2}
          width={largeur} height={hauteur} opacity={opacite} transform={`rotate(${i*360/nombre})`}/>
      })}
    </g>
    <g stroke="currentColor" fill="none" strokeWidth="1.5">
      <circle r="138.75" strokeDasharray="4 4" opacity=".45"/>
      <circle r="127.5" opacity=".65"/>
    </g>
    {active&&<circle className="souffle" r="73" opacity=".14"/>}
    <g className="coeur">
      <circle r="56"/><circle r="56" fill="url(#relief)"/>
        <g stroke="var(--p-action-ink)" fill="none" strokeWidth="6" strokeLinecap="round">
          <rect x="-9.5" y="-31" width="19" height="40" rx="9.5"/>
          <path d="M-22 -6v4a22 22 0 0 0 44 0v-4M0 20v11"/>
        </g>
    </g>
  </svg>
}

export function Traitement(){
  return <svg className="traitement" viewBox="-240 -240 480 480" aria-hidden="true" fill="currentColor">
    <circle r="137" opacity=".055"/>
    <circle r="128" fill="none" stroke="currentColor" strokeWidth="2" opacity=".18"/>
    <g className="orbite">
      {Array.from({length:nombre},(_,i)=>{
        const intensite=(i/(nombre-1))**3
        const hauteur=14+38*intensite
        return <rect key={i} x="-2.5" y={-157.5-hauteur} rx="2.5" width="5" height={hauteur}
          opacity={.12+.88*intensite} transform={`rotate(${i*360/nombre})`}/>
      })}
      <circle cy="-128" r="9"/>
    </g>
    <circle r="56"/>
    <g fill="var(--p-action-ink)">
      <circle cx="-24" r="7"/><circle r="7"/><circle cx="24" r="7"/>
    </g>
  </svg>
}
