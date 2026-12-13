// Essai contre un modèle SIMULÉ (faux-albert.mjs) : il prouve que sonder-albert.mjs fonctionne
// et ne laisse pas fuir la clé. Ce n'est pas un résultat d'Albert.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { creerFauxAlbert, PORT } from './faux-albert.mjs';

const ici = (chemin) => fileURLToPath(new URL(chemin, import.meta.url));
const FAUSSE_CLE = 'sk-FAUSSE-CLE-REPERABLE-5184-ne-doit-apparaitre-nulle-part';
const SIMULE = ici('./sorties/simule/');

// Lance la sonde avec un environnement réduit ; rend { code, sortie } sans jamais lever.
async function sonder(env) {
  try {
    const { stdout, stderr } = await promisify(execFile)(process.execPath, [ici('./sonder-albert.mjs')], {
      env: { PATH: process.env.PATH, ...env },
    });
    return { code: 0, sortie: stdout + stderr };
  } catch (e) {
    return { code: e.code, sortie: `${e.stdout}${e.stderr}` };
  }
}

const serveur = creerFauxAlbert();
before(() => new Promise((ok) => serveur.listen(PORT, '127.0.0.1', ok)));
after(() => new Promise((ok) => serveur.close(ok)));

test('sans clé : arrêt, message clair, code non nul, aucune requête', async () => {
  const { code, sortie } = await sonder({ ALBERT_BASE_URL: `http://127.0.0.1:${PORT}` });
  assert.equal(code, 2);
  assert.match(sortie, /ALBERT_API_KEY est absente/);
  assert.equal(serveur.requetesRecues(), 0);
});

test('adresse distante sans https : la clé ne part pas', async () => {
  const { code, sortie } = await sonder({ ALBERT_API_KEY: FAUSSE_CLE, ALBERT_BASE_URL: 'http://exemple.invalid' });
  assert.equal(code, 2);
  assert.match(sortie, /pas en https/);
  assert.ok(!sortie.includes(FAUSSE_CLE));
});

test('contre le faux serveur : la sonde va au bout et la clé ne sort nulle part', async () => {
  rmSync(SIMULE, { recursive: true, force: true });
  const { code, sortie } = await sonder({ ALBERT_API_KEY: FAUSSE_CLE, ALBERT_BASE_URL: `http://127.0.0.1:${PORT}` });
  assert.equal(code, 0, sortie);

  // La clé a bien servi (sinon son absence des sorties ne prouverait rien)…
  assert.ok(serveur.requetesAuthentifiees() > 10);
  // …et elle n'est ni à l'écran ni dans aucun fichier produit.
  assert.ok(!sortie.includes(FAUSSE_CLE), 'clé à l’écran');
  const fichiers = readdirSync(SIMULE, { recursive: true }).map((f) => SIMULE + f);
  assert.deepEqual(fichiers.map((f) => f.slice(SIMULE.length)).sort(), ['limites.json', 'modeles.json', 'sorties-brutes.json', 'tableau.md']);
  for (const f of fichiers) {
    const contenu = readFileSync(f, 'utf8');
    assert.ok(!contenu.includes(FAUSSE_CLE), `clé dans ${f}`);
    assert.doesNotMatch(contenu, /authorization\W+bearer \S/i, `en-tête Authorization dans ${f}`);
  }

  // Rien n'est allé dans le dossier des essais réels.
  assert.ok(!existsSync(ici('./sorties/reel/')), 'un essai simulé a écrit dans sorties/reel/');

  // Le tableau dit en toutes lettres que c'est simulé, et distingue les trois faux modèles.
  const tableau = readFileSync(SIMULE + 'tableau.md', 'utf8');
  assert.match(tableau, /MODÈLE SIMULÉ/);
  assert.match(tableau, /CE N'EST PAS UN RÉSULTAT D'ALBERT/);
  const ligne = (id) => tableau.split('\n').find((l) => l.startsWith(`| \`${id}\``));
  assert.equal(ligne('simule-complet').match(/\| oui · /g).length, 7);
  assert.match(ligne('simule-texte-seul'), /oui · .*HTTP 200, critère non rempli · .*non essayé.*refusé \(HTTP 400\).*refusé \(HTTP 422\)/);
  assert.equal(ligne('simule-limite').match(/refusé \(HTTP 429\)/g).length, 6);
  assert.match(ligne('simule-embeddings'), /(\| — ){7}\|$/);

  const brut = JSON.parse(readFileSync(SIMULE + 'sorties-brutes.json', 'utf8'));
  assert.match(brut.avertissement, /SIMULÉ/);
  assert.equal(brut.essais.find((e) => e.modele === 'simule-limite').entetes['x-ratelimit-remaining-requests'], '0');
});
