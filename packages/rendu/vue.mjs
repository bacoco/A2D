// Une vue de mesure accède uniquement à sa copie et aux ressources locales du rendu.
export async function ouvrirVue(page,base,vue,essai){
  await page.route('**/*',route=>{
    const req=route.request()
    const url=req.url()
    const chemin=url.slice(base.length)
    const autorise=url.startsWith(base)&&(req.method()==='GET'&&(
      url===vue||chemin==='theme?essai='+essai||/^(assets\/|images\/|illustration\.svg$)/.test(chemin))||
      req.method()==='POST'&&chemin==='llm'&&req.postData()===JSON.stringify({name:'apercu_variante',arguments:{id:essai}}))
    return autorise?route.continue():route.abort()
  })
  await page.goto(vue,{waitUntil:'domcontentloaded'})
}
