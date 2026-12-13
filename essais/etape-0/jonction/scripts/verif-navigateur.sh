#!/bin/sh
# Questions 3, 4 et 7 dans un vrai navigateur (agent-browser, Chromium sans fenêtre, 1440 × 900), vue « a2ui ».
# Usage : sh scripts/verif-navigateur.sh > sorties/04-navigateur.txt 2>&1   (le serveur `npm run dev` doit tourner)
# Seulement des clics et des saisies réels (agent-browser click / fill) et des lectures du DOM (agent-browser eval).
cd "$(dirname "$0")/.." || exit 1
export AGENT_BROWSER_SESSION=a2dsfr-jonction
DEPOT=$(cd ../../.. && pwd)   # pour ne pas écrire de chemin personnel dans les sorties
ab() { agent-browser "$@" 2>&1 | sed "s#$DEPOT#<dépôt>#g"; }
etat() { ab eval "$(cat scripts/etat.js)"; }
sortants() { ab eval "document.querySelector('#sortants').textContent"; }
etape() { echo; echo "### $*"; }
ONGLET() { echo ".fr-tabs__list li:nth-child($1) .fr-tabs__tab"; }

agent-browser --version
ab set viewport 1440 900
ab open "http://localhost:5185/?vue=a2ui"
ab wait 1500
ab console --clear >/dev/null
ab errors --clear >/dev/null
ab reload
ab wait 1500

etape "0. État initial (écran rendu par @a2ui/react à partir de 3 messages A2UI 1.0)"
etat

etape "3a. Question 3 — saisie réelle « Grace » dans le champ DSFR lié à /nom, puis clic sur « Valider » (bouton du GroupeBoutons)"
ab fill ".fr-grid-row .fr-input" "Grace"; ab wait 200
ab click ".fr-btns-group li:nth-child(1) .fr-btn"; ab wait 200
echo "modèle de données /nom :"; ab eval "window.__a2ui.moteur.getSurface('ecran').dataModel.get('/nom')"
echo "enveloppes sorties du moteur (outboundListener) :"; sortants
etape "3b. Clic sur « Bouton seul »"
ab click "main > [style*=contents] > .fr-btn"; ab wait 200; sortants

etape "4a. Question 4 — clic réel sur l'onglet « Historique », saisie d'une note, focus laissé dans la note"
ab click "$(ONGLET 2)"; ab wait 400
ab fill ".fr-tabs__panel--selected .fr-input" "note en cours"; ab wait 200
etat
etape "4b. updateComponents du SEUL composant « alerte » : onglet choisi, saisies et focus doivent rester"
ab click "#maj-alerte"; ab wait 400; etat
etape "4c. updateComponents du SEUL Bouton « b_brouillon » (enfant du groupe, rendu par le tableau buttons)"
ab click "#maj-bouton"; ab wait 400; etat
etape "4d. updateComponents du SEUL Texte « o2_texte », dans l'onglet affiché"
ab click "#maj-onglet-texte"; ab wait 400; etat
etape "4e. Ajout d'un onglet par message (Onglets + nouvel Onglet + son Texte)"
ab click "#ajout-onglet"; ab wait 400; etat
etape "4f. Clic réel sur l'onglet ajouté « Échanges » : il doit être choisi et son contenu visible"
ab click "$(ONGLET 3)"; ab wait 400; etat
etape "4g. Retour sur « Historique » : la note saisie est-elle toujours là ?"
ab click "$(ONGLET 2)"; ab wait 400; etat
ab eval "window.scrollTo(0,0)" >/dev/null
ab screenshot --full "$PWD/sorties/capture-a2ui-apres-mises-a-jour.png"

etape "4h. Message invalide (composant inconnu) : enveloppe d'erreur, écran inchangé"
ab click "#invalide"; ab wait 300
ab eval "JSON.stringify(JSON.parse(document.querySelector('#sortants').textContent).filter(m => m.error))"
ab eval "document.querySelector('main h1').textContent"

etape "7a. Question 7 — accordéon écrit en HTML brut dans le Libre initial : avant puis après un clic réel"
ab eval "JSON.stringify(JSON.parse($(etat)).accordeons)"
ab click "[data-composant=Libre] .fr-accordion__btn"; ab wait 700
ab eval "JSON.stringify(JSON.parse($(etat)).accordeons)"
etape "7b. Libre ajouté APRÈS coup par message, avec script, onclick, onerror et lien javascript: injectés"
ab click "#ajout-libre"; ab wait 700
ab eval "JSON.stringify({ nbLibre: document.querySelectorAll('[data-composant=Libre]').length, htmlDuSecond: document.querySelectorAll('[data-composant=Libre]')[1].innerHTML.slice(0, 260), scripts: document.querySelectorAll('main script').length, attributsOn: [...document.querySelectorAll('main *')].flatMap(e => e.getAttributeNames()).filter(a => a.startsWith('on')), hrefDuLien: document.querySelector('[data-composant=Libre] a.fr-link').getAttribute('href') })"
etape "7c. Clics réels sur le paragraphe (qui portait onclick) et sur le lien (qui portait javascript:), puis lecture du témoin"
ab click "[data-composant=Libre] p.fr-text--sm"; ab click "[data-composant=Libre] a.fr-link"; ab wait 300
ab eval "JSON.stringify({ temoinInjection: String(window.__injection) })"
etape "7d. Accordéon du Libre ajouté après coup : avant puis après un clic réel"
ab eval "JSON.stringify(JSON.parse($(etat)).accordeons[1])"
ab click "#libre2-accordeon ~ * .fr-accordion__btn, [aria-controls=libre2-accordeon]"; ab wait 700
ab eval "JSON.stringify(JSON.parse($(etat)).accordeons[1])"
ab eval "document.querySelector('[aria-controls=libre2-accordeon]').scrollIntoView({block:'center'})" >/dev/null
ab screenshot "$PWD/sorties/capture-libre-1440.png"

etape "8. Console du navigateur depuis le rechargement"
ab console
etape "9. Erreurs de page depuis le rechargement (rien en dessous = aucune)"
ab errors
etape "10. Requêtes en échec (statut >= 400)"
ab eval "JSON.stringify(performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).map(r => r.name + ' ' + r.responseStatus))"
