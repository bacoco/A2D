const traits={
  Réglages:'M10 3h4l.6 2.4 2 .9 2.2-1.1 2 3.5-2 1.7v3.2l2 1.7-2 3.5-2.2-1.1-2 .9L14 21h-4l-.6-2.4-2-.9-2.2 1.1-2-3.5 2-1.7v-3.2l-2-1.7 2-3.5 2.2 1.1 2-.9zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
  Style:'M3 5h18M3 12h18M3 19h18M8 2v6M16 9v6M9 16v6',
  Utiliser:'M6 4l13 8-13 8z',
  Montrer:'M4 3l16 7-7 2-2 8zM13 13l6 6',
  Annoter:'M5 4h14q2 0 2 2v10q0 2-2 2H10l-6 4v-4q-2 0-2-2V6q0-2 3-2zM7 9h10M7 13h6',
  Déplacer:'M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3',
  Repères:'M4 9h16M4 15h16M10 4L8 20M16 4l-2 16',
  Annuler:'M8 5L3 10l5 5M3 10h11a6 6 0 016 6v3',
  Fenêtre:'M13 4h7v7M20 4l-9 9M9 5H5q-2 0-2 2v12q0 2 2 2h12q2 0 2-2v-4',
  Propriétés:'M5 4h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V6q0-2 2-2zM15 4v16',
  Structure:'M3 7l9-5 9 5-9 5zM3 12l9 5 9-5M3 17l9 5 9-5',
  Discussion:'M3 4h18v13H9l-6 4zM8 10h.2M12 10h.2M16 10h.2',
  Pause:'M9 5v14M15 5v14',
  Image:'M3 4h18v16H3zM3 17l5-5 4 4 4-5 5 6M10 9a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',
  Voix:'M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4',
  Trombone:'M8 13l6-6a2.1 2.1 0 0 1 3 3l-8 8a4.2 4.2 0 0 1-6-6l9-9a5.7 5.7 0 0 1 8 8l-9 9',
  Envoi:'M22 2 9 15M22 2l-7 20-6-7-7-6 20-7z',
  Plus:'M5 12h14M12 5v14',
  Menu:'M5 11.2a.8.8 0 1 0 0 1.6a.8.8 0 1 0 0-1.6M12 11.2a.8.8 0 1 0 0 1.6a.8.8 0 1 0 0-1.6M19 11.2a.8.8 0 1 0 0 1.6a.8.8 0 1 0 0-1.6',
  Moins:'M5 12h14',
  Envoyer:'M12 20V4m-7 7 7-7 7 7',
  Monter:'M12 19V5M6 11l6-6 6 6',
  Descendre:'M12 5v14M6 13l6 6 6-6',
  Gauche:'M19 12H5M11 6l-6 6 6 6',
  Droite:'M5 12h14M13 6l6 6-6 6',
  Soleil:'M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4M16 12a4 4 0 1 1-8 0a4 4 0 1 1 8 0',
  Lune:'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  Auto:'M12 3a9 9 0 1 1 0 18a9 9 0 1 1 0-18M12 3v18M12 7h4M12 11h5M12 15h4',
  Côte:'M4 4h16v16H4zM12 4v16',
  Dupliquer:'M8 8h12v12H8zM16 8V4H4v12h4',
  Supprimer:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13'
}
export function Icone({nom}:{nom:keyof typeof traits}){
  return <svg className="icone" width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={traits[nom]}/></svg>
}
export function Signature(){
  return <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
    {/* Signe de Shape : un S fait de deux blocs, l'esquisse au-dessus, la page construite dessous. */}
    <path d="M12 4h13v10H12a5 5 0 0 1 0-10Z" fill="var(--p-accent)"/>
    <path d="M5 16h13a5 5 0 0 1 0 10H5Z" fill="var(--p-ink)"/>
  </svg>
}
