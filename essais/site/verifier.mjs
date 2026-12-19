// Simuler un site publié dans un sous-dossier, comme un projet GitHub Pages.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'

const dossier = process.argv[2] ? pathToFileURL(process.argv[2] + '/') : new URL('../../docs/', import.meta.url)
const racine = new URL('https://exemple.invalid/Shape/')
const lire = nom => readFileSync(new URL(nom, dossier), 'utf8')
const films = readdirSync(new URL('films/', dossier)).filter(f => f.endsWith('.webm')).sort()
assert(films.includes('decouvrir.webm'), 'Film général absent')

function verifier(page, chemin) {
  const cible = new URL(chemin, new URL(page, racine))
  assert(cible.href.startsWith(racine.href), `${page} sort du site en chargeant ${chemin}`)
  const nom = cible.pathname.slice(racine.pathname.length)
  const fichier = new URL(nom.endsWith('/') || !nom ? nom + 'index.html' : nom, dossier)
  const info = statSync(fichier)
  assert(info.isFile() && info.size > 0, fileURLToPath(fichier))
  return nom
}

const canevas = ['canevas.webm','libre.webm','pilotage.webm','relier.webm']
for (const film of canevas) assert(films.includes(film), 'Vidéo du canevas absente · ' + film)
for (const page of ['index.html', 'videos/index.html', 'canevas/index.html', 'presentation/index.html']) {
  const html = lire(page)
  for (const [, chemin] of html.matchAll(/(?:src|poster|href)="([^"]+)"/g)) {
    if (chemin.startsWith('https://')) continue
    if (chemin.startsWith('#')) assert(html.includes(`id="${chemin.slice(1)}"`), chemin)
    else verifier(page, chemin)
  }
  if (page === 'presentation/index.html') continue
  const videos = [...html.matchAll(/<video\b[^>]*src="([^"]+)"[^>]*>([\s\S]*?)<\/video>/g)]
  const sources = videos.map(([, src, contenu]) => {
    const nom = verifier(page, src)
    const sousTitres = contenu.match(/<track\b[^>]*src="([^"]+)"/)?.[1]
    assert(sousTitres, nom)
    assert.equal(verifier(page, sousTitres), nom.replace(/\.webm$/, '.vtt'))
    return nom
  })
  const selection = page === 'canevas/index.html' ? canevas : films
  if (selection === films) {
    assert.equal(html.match(/<article [^>]*class="tutorial"/g)?.length, films.length - 1)
    assert(html.includes('Les ' + (films.length - 1) + ' <em>démonstrations.'), page)
    assert(html.includes('href="' + (page === 'index.html' ? './' : '../') + 'canevas/"'), page)
  }
  assert.deepEqual(sources.sort(), selection.map(f => 'films/' + f), page)
  const series = [...html.matchAll(/data-movie="([^"]+)" data-count="(\d+)"/g)]
  assert.deepEqual(series.map(([, film]) => film + '.webm').sort(), selection, 'Images par étape sur ' + page)
  for (const [, film, nombre] of series) {
    assert(Number(nombre) > 0, film)
    for (let i = 0; i < Number(nombre); i++) verifier('videos/player.js', `images/${film}-${i}.webp`)
  }
}

for (const [, id] of lire('shape.js').matchAll(/^  '([\w-]+)': \[/gm)) {
  verifier('index.html', `assets/captures/${id}.png`)
  verifier('index.html', `assets/thumbs/${id}.webp`)
}

for (const feuille of ['shape.css', 'videos/cinema.css']) {
  for (const [, url] of lire(feuille).matchAll(/url\(['"]?([^'")]+)['"]?\)/g)) verifier(feuille, url)
}
console.log(`${films.length} films sous-titrés dont quatre sur la page du canevas. Liens et images vérifiés.`)
