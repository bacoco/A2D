// Cœur d'essai : état des surfaces + validation, sans MCP, sans modèle, sans DOM.
// Tout le travail est fait par les paquets officiels :
//   - RendererState (@a2ui/agent) : applique un message et le valide, tout ou rien (il enveloppe MessageProcessor de @a2ui/web_core) ;
//   - validatePayload (@a2ui/agent) : valide sans appliquer ;
//   - mapErrorToRendererMessage (@a2ui/web_core) : convertit une exception en message « error » du protocole.
// Ce fichier n'ajoute que : la mise en forme des messages, l'id du composant fautif, la relecture de l'arbre, les écouteurs.
import {fileURLToPath} from 'node:url';
import {CatalogConfig, RendererState, validatePayload} from '@a2ui/agent';
import {mapErrorToRendererMessage} from '@a2ui/web_core/processing';

export const VERSION = '1.0';
// Le fichier du catalogue de base est dans @a2ui/web_core, mais hors de ses « exports » : on passe par son chemin.
export const CATALOGUE_DE_BASE = fileURLToPath(
  new URL('v1_0/schemas/catalogs/basic/catalog.json', import.meta.resolve('@a2ui/web_core')));

/** Erreur de validation prête à revenir comme résultat d'outil : le corps du message « error » d'A2UI + l'id du composant. */
export class ErreurA2ui extends Error {
  constructor(cause, surfaceId, composants) {
    super(cause.message);
    const {error} = mapErrorToRendererMessage(cause, {version: VERSION, surfaceId});
    const indice = /^\/components\/(\d+)/.exec(error.path ?? '')?.[1];
    this.erreur = {...error, ...(indice !== undefined && composants?.[indice]?.id ? {composantId: composants[indice].id} : {})};
  }
}

export class Coeur {
  #etat;
  #ecouteurs = new Set();

  constructor(cheminCatalogue = CATALOGUE_DE_BASE) {
    this.catalogue = CatalogConfig.fromPath(cheminCatalogue).catalog;
    this.#etat = new RendererState([this.catalogue]);
  }

  /** `ecouteur(messages, surfaceId)` est appelé après chaque changement accepté. Rend la fonction de désabonnement. */
  ecouter(ecouteur) {
    this.#ecouteurs.add(ecouteur);
    return () => this.#ecouteurs.delete(ecouteur);
  }

  get surfaces() {
    return this.#etat.surfaceIds;
  }

  creerSurface(surfaceId, composants, donnees) {
    return this.#appliquer(surfaceId, composants, [{version: VERSION, createSurface: {
      surfaceId, catalogId: this.catalogue.id, components: composants, ...(donnees ? {dataModel: donnees} : {})}}]);
  }

  /** Chaque composant donné remplace la définition complète du composant de même `id` (règle d'A2UI). */
  modifierComposants(surfaceId, composants) {
    return this.#appliquer(surfaceId, composants, [{version: VERSION, updateComponents: {surfaceId, components: composants}}]);
  }

  /** Contrôle une description complète sans toucher à l'état. Rend `null` si elle est valide, sinon l'erreur. */
  valider(composants) {
    const surfaceId = 'validation';
    try {
      validatePayload([this.catalogue], [{version: VERSION, createSurface: {surfaceId, catalogId: this.catalogue.id, components: composants}}]);
      return null;
    } catch (e) {
      return new ErreurA2ui(e, surfaceId, composants).erreur;
    }
  }

  lireSurface(surfaceId) {
    const surface = this.#etat.getSurface(surfaceId);
    if (!surface) return undefined;
    return {
      surfaceId,
      catalogId: surface.catalog.id,
      // web_core range « @metadata » à part des autres propriétés : on le remet pour relire ce qui a été écrit.
      composants: [...surface.componentsModel.entries].map(([id, c]) => (
        {id, component: c.type, ...c.properties, ...(c.metadata ? {'@metadata': c.metadata} : {})})),
      donnees: surface.dataModel.get('/') ?? {},
    };
  }

  /** L'état courant sous forme de messages A2UI : de quoi afficher les surfaces dans un moteur de rendu qui arrive en retard. */
  instantane(surfaceId) {
    return (surfaceId ? [surfaceId] : this.surfaces).map(id => this.lireSurface(id)).filter(Boolean).map(s => ({
      version: VERSION,
      createSurface: {surfaceId: s.surfaceId, catalogId: s.catalogId, components: s.composants, dataModel: s.donnees},
    }));
  }

  #appliquer(surfaceId, composants, messages) {
    try {
      this.#etat.commit(messages); // valide puis applique ; en cas de refus, l'état reste tel quel
    } catch (e) {
      throw new ErreurA2ui(e, surfaceId, composants);
    }
    for (const ecouteur of this.#ecouteurs) ecouteur(messages, surfaceId);
    return messages;
  }
}
