// Question 7 : le composant `Libre` — fragment HTML nettoyé par DOMPurify 3.5.1 (aucun nettoyeur maison).
import {describe, test, expect} from 'vitest';
import {nettoyer} from '../src/libre';
import {maj} from '../src/ecran';
import {monter, injecter} from './aide';

const PIEGE =
  '<p class="fr-text--sm" onclick="window.__injection = \'onclick\'">Texte gardé</p>' +
  '<script>window.__injection = "script"</script>' +
  '<img src="x" onerror="window.__injection = \'onerror\'" alt="">' +
  '<a class="fr-link" href="javascript:window.__injection=\'href\'">lien</a>' +
  '<iframe src="https://exemple.invalid"></iframe>' +
  '<form action="https://exemple.invalid"><input name="x"></form>' +
  '<svg><script>window.__injection = "svg"</script></svg>' +
  '<section class="fr-accordion"><h3 class="fr-accordion__title">' +
  '<button type="button" class="fr-accordion__btn" aria-expanded="false" aria-controls="acc-1">Titre</button></h3>' +
  '<div class="fr-collapse" id="acc-1"><p>Contenu</p></div></section>';

describe('Q7 — composant Libre', () => {
  test('nettoyer() retire script, attributs on…, lien javascript:, iframe ; garde classes, id et aria-*', () => {
    const propre = nettoyer(PIEGE);
    console.log('HTML NETTOYÉ :', propre);
    expect(propre).not.toMatch(/<script/i);
    expect(propre).not.toMatch(/\son\w+\s*=/i);
    expect(propre).not.toMatch(/javascript:/i);
    expect(propre).not.toMatch(/<iframe/i);
    expect(propre).not.toMatch(/<svg/i);
    expect(propre).toContain('<p class="fr-text--sm">Texte gardé</p>');
    expect(propre).toContain('class="fr-accordion__btn"');
    expect(propre).toContain('aria-expanded="false"');
    expect(propre).toContain('aria-controls="acc-1"');
    expect(propre).toContain('id="acc-1"');
  });

  test('Libre ajouté APRÈS coup par message : affiché, sans script ni attribut on… dans le DOM', async () => {
    const {container, moteur, sortants} = await monter();
    expect(container.querySelector('[data-composant=Libre] .fr-accordion__btn')!.textContent).toBe('Accordéon écrit en HTML brut');
    await injecter(moteur, maj([
      {id: 'root', component: 'Page', enfants: ['titre', 'libre', 'libre2']},
      {id: 'libre2', component: 'Libre', html: PIEGE},
    ]));
    expect(sortants).toEqual([]);
    const libres = container.querySelectorAll('[data-composant=Libre]');
    expect(libres).toHaveLength(2);
    const second = libres[1];
    expect(second.querySelector('p.fr-text--sm')!.textContent).toBe('Texte gardé');
    expect(second.querySelector('script, iframe, svg')).toBeNull();
    expect([...second.querySelectorAll('*')].flatMap(e => e.getAttributeNames()).filter(a => a.startsWith('on'))).toEqual([]);
    expect(second.querySelector('a')!.hasAttribute('href')).toBe(false);
    expect((window as any).__injection).toBeUndefined();
    // Constat à connaître : le formulaire et son action externe sont GARDÉS par les réglages par défaut de DOMPurify.
    console.log('FORMULAIRE APRÈS NETTOYAGE :', second.querySelector('form')?.outerHTML ?? '(retiré)');
  });

  test('la propriété `html` peut être liée au modèle de données : le fragment est nettoyé à chaque changement', async () => {
    const {container, moteur} = await monter();
    await injecter(moteur, [
      ...maj([{id: 'libre', component: 'Libre', html: {'@path': '/fragment'}}]),
      {version: '1.0', updateDataModel: {surfaceId: 'ecran', path: '/fragment', value: '<b onmouseover="x()">gras</b><script>1</script>'}},
    ]);
    expect(container.querySelector('[data-composant=Libre]')!.innerHTML).toBe('<b>gras</b>');
  });
});
