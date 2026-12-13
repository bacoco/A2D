// Composant `Libre` : un fragment HTML nettoyé par DOMPurify (3.5.1, version figée) avant insertion.
// Aucun nettoyeur maison : réglages par défaut de DOMPurify, restreints au profil HTML (ni SVG ni MathML).
import DOMPurify from 'dompurify';
import {createComponentImplementation} from '@a2ui/react';
import {LibreApi} from './contrats';

export const nettoyer = (html: string): string => DOMPurify.sanitize(html, {USE_PROFILES: {html: true}});

export const Libre = createComponentImplementation(LibreApi, ({props}) => (
  <div data-composant="Libre" dangerouslySetInnerHTML={{__html: nettoyer(String(props.html ?? ''))}} />
));
