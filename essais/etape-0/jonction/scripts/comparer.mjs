// Compare les mesures des vues « a2ui » et « variantes » à la vue « direct » (référence), élément par élément.
// Un écart est signalé au-delà de 0,5 px (position, taille) ou dès qu'un style calculé diffère.
import {readFileSync} from 'node:fs';
const lire = vue => JSON.parse(readFileSync(new URL(`../sorties/mesures-${vue}.json`, import.meta.url), 'utf8'));
const reference = lire('direct');
const TOLERANCE = 0.5;

for (const vue of ['a2ui', 'variantes']) {
  const autre = lire(vue);
  const ecarts = [];
  const decales = []; // éléments dont seule la position change : conséquence d'un écart situé plus haut dans la page
  const parNom = new Map(autre.mesures.map(m => [m.sonde, m]));
  for (const ref of reference.mesures) {
    const m = parNom.get(ref.sonde);
    if (!m) { ecarts.push(`${ref.sonde} : absent de la vue « ${vue} »`); continue; }
    parNom.delete(ref.sonde);
    const lignes = [];
    for (const c of ['x', 'y', 'largeur', 'hauteur'])
      if (Math.abs((ref[c] ?? 0) - (m[c] ?? 0)) > TOLERANCE) lignes.push(`${c} ${ref[c]} → ${m[c]} (${(m[c] - ref[c] > 0 ? '+' : '') + Math.round((m[c] - ref[c]) * 100) / 100} px)`);
    for (const p of Object.keys(ref.styles ?? {}))
      if (ref.styles[p] !== m.styles?.[p]) lignes.push(`${p} « ${ref.styles[p]} » → « ${m.styles?.[p]} »`);
    if (ref.texte !== m.texte) lignes.push(`texte « ${ref.texte} » → « ${m.texte} »`);
    if (lignes.length && lignes.every(l => /^[xy] /.test(l))) { decales.push(`${ref.sonde} (${lignes.join(', ')})`); continue; }
    if (lignes.length) ecarts.push(`${ref.sonde} <${m.balise}> (parent direct : <${ref.parent}> → <${m.parent}>)\n      ${lignes.join('\n      ')}`);
  }
  for (const nom of parNom.keys()) ecarts.push(`${nom} : présent dans « ${vue} », absent de « direct »`);
  const parentsHotes = autre.mesures.filter(m => m.parent?.startsWith('a2ui-')).length;
  console.log(`\n=== « ${vue} » comparée à « direct » : ${reference.mesures.length} éléments mesurés, ${ecarts.length} avec écart de taille ou de style, ${decales.length} seulement décalés ===`);
  console.log(`    fenêtre ${autre.fenetre} ; <main> ${reference.main.largeur} × ${reference.main.hauteur} px (direct) contre ${autre.main.largeur} × ${autre.main.hauteur} px`);
  console.log(`    éléments hôtes dans <main> : ${autre.nbHotes} (${autre.hotes.join(', ')}) ; ${parentsHotes} éléments mesurés ont un hôte pour parent direct`);
  for (const e of ecarts) console.log(`  - ${e}`);
  if (decales.length) console.log(`  · seulement décalés (même taille, mêmes styles) : ${decales.join(' ; ')}`);
  if (!ecarts.length && !decales.length) console.log('  aucun écart');
}
