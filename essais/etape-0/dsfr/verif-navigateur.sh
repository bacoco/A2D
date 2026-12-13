#!/bin/sh
# Vérification dans un vrai navigateur (agent-browser, Chromium sans fenêtre) de l'application servie sur le port 5183.
# Usage : sh verif-navigateur.sh > sorties/09-navigateur.txt 2>&1     (le serveur `npm run preview` doit tourner)
# N'utilise que des clics réels (agent-browser click) et des lectures du DOM (agent-browser eval).
cd "$(dirname "$0")" || exit 1
export AGENT_BROWSER_SESSION=a2dsfr-dsfr
URL=http://localhost:5183/
ab() { agent-browser "$@" 2>&1; }
etat() { ab eval "JSON.stringify(($(cat verif-etat-onglets.js))('$1'))"; }
etape() { echo; echo "### $*"; }

agent-browser --version
ab set viewport 1440 900
ab open "$URL"
ab wait 1500
ab console --clear >/dev/null
ab errors --clear >/dev/null
ab reload
ab wait 1500

etape "1. Planche : les 18 composants, les polices, les icônes, la grille (verif-planche.js ; « echecs » doit être vide)"
ab eval "$(cat verif-planche.js)"
ab eval "window.scrollTo(0,0)" >/dev/null
ab screenshot --full "$PWD/sorties/planche-1440.png"

etape "2. Question 4 — groupe A (onglets non contrôlés, bascule par le JS du DSFR). État au premier rendu"
etat groupe-a
etape "2a. Clic sur A2 (présent dès le premier rendu) : A2 doit être sélectionné et son contenu visible"
ab click "#tabpanel-groupe-a-1"; ab wait 400; etat groupe-a
etape "2b. Ajout d'un onglet APRÈS le premier rendu (clic sur « Ajouter un onglet au groupe A »)"
ab click "#ajouter-onglet"; ab wait 400; etat groupe-a
etape "2c. Clic sur le nouvel onglet A3 : il doit être sélectionné et son contenu visible"
ab click "#tabpanel-groupe-a-2"; ab wait 400; etat groupe-a
etape "2d. Retrait de l'onglet A3 alors qu'il est sélectionné : que reste-t-il de sélectionné et de visible ?"
ab click "#retirer-onglet"; ab wait 400; etat groupe-a
etape "2e. Clic sur A1 après ce retrait"
ab click "#tabpanel-groupe-a-0"; ab wait 400; etat groupe-a

etape "3. Groupe B et accordéon MONTÉS après le premier rendu"
etat groupe-b
ab click "#basculer-tardif"; ab wait 400; etat groupe-b
etape "3a. Clic sur B2"
ab click "#tabpanel-groupe-b-1"; ab wait 400; etat groupe-b
etape "3b. Accordéon monté après coup : avant puis après un clic sur son bouton"
ACC='(() => { const b = document.querySelector("#accordeon-tardif__toggle-btn"); const c = document.querySelector("#accordeon-tardif-collapse"); return JSON.stringify({ ariaExpanded: b.getAttribute("aria-expanded"), repliOuvert: c.classList.contains("fr-collapse--expanded"), hauteurContenu: Math.round(c.getBoundingClientRect().height), prisEnChargeParLeJsDsfr: c.hasAttribute("data-fr-js-collapse") }); })()'
ab eval "$ACC"
ab click "#accordeon-tardif__toggle-btn"; ab wait 600; ab eval "$ACC"
ab eval "document.querySelector('[data-essai=dynamique]').scrollIntoView()" >/dev/null
ab screenshot "$PWD/sorties/dynamique-1440.png"
etape "3c. Démontage du groupe B et de l'accordéon, puis remontage et nouveau clic sur B2"
ab click "#basculer-tardif"; ab wait 400; etat groupe-b
ab click "#basculer-tardif"; ab wait 400; ab click "#tabpanel-groupe-b-1"; ab wait 400; etat groupe-b

etape "4. Groupe C (onglets contrôlés, bascule par React) : ajout de C3 puis clic sur C3"
ab click "#ajouter-controle"; ab wait 300; ab click "#tabpanel-groupe-c-2"; ab wait 300
ab eval "JSON.stringify({ selectionne: [...document.querySelectorAll('#groupe-c .fr-tabs__tab[aria-selected=true]')].map(b => b.textContent), contenu: document.querySelector('#groupe-c [data-contenu=C]').textContent })"

etape "5. Autres interactions de la planche"
echo "- Pagination : clic sur la page 4 (getPageLinkProps → onClick → état React → defaultPage)"
ab click "[data-lot1=Pagination] a[href='#page-4']"; ab wait 300
ab eval "JSON.stringify({ etatReact: document.querySelector('[data-essai=page-courante]').textContent, pageMarqueeCourante: document.querySelector('[data-lot1=Pagination] [aria-current=true]').textContent })"
echo "- Alerte refermable : nombre d'alertes avant et après un clic sur la croix"
ab eval "document.querySelectorAll('[data-lot1=Alerte] .fr-alert').length"
ab click "[data-lot1=Alerte] .fr-alert .fr-link--close"; ab wait 300
ab eval "document.querySelectorAll('[data-lot1=Alerte] .fr-alert').length"
echo "- Case à cocher : clic sur le libellé « téléphone » (nativeInputProps.onChange → état React)"
ab click "[data-lot1='Case à cocher'] input[value='téléphone'] + label"; ab wait 300
ab eval "JSON.stringify([...document.querySelectorAll('[data-lot1=\"Case à cocher\"] input')].map(i => i.value + '=' + i.checked))"
echo "- Liste déroulante (SelectNext) : choix de « Occitanie »"
ab select "[data-lot1='Liste déroulante'] select" occ; ab wait 300
ab eval "document.querySelector('[data-lot1=\"Liste déroulante\"] select').value"
echo "- Tag supprimable : nombre de tags avant et après un clic (en mode « react », le JS du DSFR ne retire PAS le tag : il émet dsfr.dismiss et un avertissement)"
ab eval "document.querySelectorAll('[data-lot1=Tag] .fr-tag').length"
ab click "[data-lot1=Tag] .fr-tag--dismiss"; ab wait 400
ab eval "document.querySelectorAll('[data-lot1=Tag] .fr-tag').length"

etape "6. Console du navigateur depuis le rechargement (messages)"
ab console
etape "7. Erreurs de page depuis le rechargement (rien en dessous = aucune)"
ab errors
etape "8. Requêtes en échec (statut >= 400) parmi les ressources chargées"
ab eval "JSON.stringify(performance.getEntriesByType('resource').filter(r => r.responseStatus >= 400).map(r => r.name + ' ' + r.responseStatus))"
ab eval "performance.getEntriesByType('resource').map(r => r.name.replace(location.origin, '') + ' ' + r.responseStatus + ' ' + r.encodedBodySize + ' octets').join('\n')"
