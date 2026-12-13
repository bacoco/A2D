export function Micro(){
  const surface=new URLSearchParams(location.search).get('surface')||'ecran'
  return <section className="micro"><h1>Micro · {surface}</h1><p>Enregistrement indisponible</p></section>
}
