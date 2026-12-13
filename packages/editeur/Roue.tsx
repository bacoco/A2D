import {graduation,nombre} from './niveaux.mjs'

type Etat={niveaux:number[],active:boolean,pause:boolean,maintien:boolean}

export function Roue({niveaux,active,pause,maintien}:Etat){
  const force=active?niveaux[0]??0:0
  const largeur=active?4:3.5
  return <svg viewBox="-240 -240 480 480" aria-hidden="true" fill="currentColor">
    <defs>
      <radialGradient id="halo">
        <stop stopColor="currentColor"/>
        <stop offset="1" stopColor="currentColor" stopOpacity="0"/>
      </radialGradient>
    </defs>
    <circle r={255*(.66+.16*force)} fill="url(#halo)" opacity={.12+.55*force}/>
    <g className="onde" opacity={pause?.35:active?1:.7}>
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
    {active&&!pause&&<circle className="souffle" r="73" opacity=".14"/>}
    <g className="coeur">
      <circle r="56"/>
      {active&&!maintien?<rect x="-22" y="-22" width="44" height="44" rx="6" fill="var(--p-action-ink)"/>:
        <g stroke="var(--p-action-ink)" fill="none" strokeWidth="6" strokeLinecap="round">
          <rect x="-9.5" y="-31" width="19" height="40" rx="9.5"/>
          <path d="M-22 -6v4a22 22 0 0 0 44 0v-4M0 20v11"/>
        </g>}
    </g>
  </svg>
}
