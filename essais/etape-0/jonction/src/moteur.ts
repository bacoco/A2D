// Création du moteur, avec les réglages établis par le chantier « rendu ».
import {MessageProcessor, STRICT_VALIDATION, type Catalog} from '@a2ui/web_core';
import type {ReactCatalogComponent} from '@a2ui/react';

export type Sortant = Record<string, any>; // enveloppes `action` ou `error` du protocole 1.0

export function creerMoteur(catalogues: Catalog<any, any>[], versLAgent: (message: Sortant) => void) {
  return new MessageProcessor<ReactCatalogComponent>(catalogues, undefined, {
    validationConfig: {...STRICT_VALIDATION, allowOrphanComponents: true},
    outboundListener: m => versLAgent(m as Sortant),
    unifiedOutbound: true, // actions ET erreurs sortent en enveloppes du protocole
    reportErrorsOnly: true, // une erreur est signalée, pas levée
  });
}
