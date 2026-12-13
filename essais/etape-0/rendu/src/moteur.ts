// Création du moteur : un seul endroit pour les réglages constatés utiles pendant l'essai.
import {MessageProcessor, STRICT_VALIDATION, type RendererErrorMessage} from '@a2ui/web_core';
import type {ReactCatalogComponent} from '@a2ui/react';
import {catalogueNeutre} from './catalogue-neutre';
import {catalogueNeutreB} from './catalogue-neutre-b';

export type Sortant = Record<string, unknown>; // enveloppes `action` ou `error` (protocole 1.0)

export function creerMoteur(versLAgent: (message: Sortant) => void, surErreur?: (e: RendererErrorMessage) => void) {
  return new MessageProcessor<ReactCatalogComponent>([catalogueNeutre, catalogueNeutreB], undefined, {
    // Constaté : la validation stricte (catalogue, références, orphelins) est sur option.
    // On autorise les orphelins : sans cela on ne peut pas retirer un enfant d'un parent.
    validationConfig: {...STRICT_VALIDATION, allowOrphanComponents: true},
    // Les actions ET les erreurs sortent au format du protocole, par le même canal.
    outboundListener: m => versLAgent(m as Sortant),
    unifiedOutbound: true,
    errorHandler: surErreur,
    reportErrorsOnly: true, // une erreur ne lève pas d'exception : elle est signalée
  });
}
