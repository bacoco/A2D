#!/bin/sh
set -eu
export AGENT_BROWSER_SESSION=a2dsfr-planche-$$
trap 'agent-browser close >/dev/null' EXIT
agent-browser set viewport 1440 900
for vue in dossier preferences planche; do
  agent-browser open "http://127.0.0.1:5186/?vue=$vue"
  agent-browser wait 'main h1'
  agent-browser eval 'document.fonts.ready.then(()=>document.querySelector("main h1").getBoundingClientRect().height)'
  agent-browser screenshot --full "$PWD/essais/produit/$vue.png" | sed "s#$PWD#<dépôt>#"
  test -z "$(agent-browser errors)"
done
agent-browser eval '(() => {
  const elements="main h1 p .fr-btn .fr-btns-group .fr-link .fr-input .fr-select .fr-checkbox-group .fr-radio-group table .fr-badge .fr-tag .fr-alert .fr-tabs .fr-card .fr-breadcrumb .fr-pagination progress".split(" ")
  const absents=elements.filter(s=>!(s==="main"?document:document.querySelector("main")).querySelector(s)?.getBoundingClientRect().width)
  if(absents.length||document.querySelector("aside style"))throw Error("Échec "+absents)
  return elements
})()'
agent-browser console --clear >/dev/null
agent-browser fill 'main .fr-grid-row input.fr-input' 'Camille'
agent-browser click 'main .fr-btns-group li:first-child button'
agent-browser click '.fr-tabs__list li:nth-child(2) button'
agent-browser wait 500
agent-browser eval '(() => {
  const champ=document.querySelector("main .fr-grid-row input.fr-input")
  if(champ.value!=="Camille"||!document.querySelector(".fr-tabs__panel--selected input"))throw Error("Saisie ou onglet")
  return champ.value
})()'
agent-browser console | grep '"name":"valider".*"sourceComponentId":"b_valider".*"nom":"Camille"'
agent-browser click '.fr-pagination a[href="#page-2"]:not(.fr-pagination__link--next)'
agent-browser wait '.fr-pagination a[aria-current="true"][href="#page-2"]'
test -z "$(agent-browser errors)"
