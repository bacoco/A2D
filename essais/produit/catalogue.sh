#!/bin/sh
set -eu
export AGENT_BROWSER_SESSION=a2dsfr-catalogue-$$
trap 'agent-browser close >/dev/null' EXIT
agent-browser errors --clear
agent-browser set viewport 1440 900
agent-browser open 'http://127.0.0.1:5186/?vue=planche'
agent-browser wait '[data-noeud=demo_PiedPage] footer'
agent-browser wait 500
agent-browser eval '(() => {
  const ajouts=[...document.querySelectorAll("[data-noeud^=demo_]")]
  const absents=ajouts.filter(e=>!(e.firstElementChild?.getBoundingClientRect().width>0))
  const image=document.querySelector("main figure img")
  if(ajouts.length!==36||absents.length||!image.naturalWidth||document.querySelector(".fr-logo")||document.documentElement.scrollWidth>1440)throw Error("Planche incomplète "+absents.map(e=>e.dataset.noeud))
  return ajouts.map(e=>e.dataset.noeud)
})()'
agent-browser press Tab
agent-browser press Enter
test "$(agent-browser eval 'document.activeElement===document.querySelector("main")')" = true
echo 'Évitement au clavier vers le contenu'
agent-browser click '[data-noeud=demo_Modale] > button'
agent-browser wait 'dialog[open] .fr-modal__body'
agent-browser get text 'dialog[open]'
agent-browser click 'dialog[open] .fr-btn--close'
agent-browser wait 500
agent-browser click '[data-noeud=demo_ParametresAffichage] > button'
agent-browser wait 'dialog[open] .fr-display'
agent-browser get text 'dialog[open]'
agent-browser click 'dialog[open] .fr-btn--close'
agent-browser wait 500
agent-browser click '[data-noeud=demo_Accordeon] .fr-accordion__btn'
agent-browser wait 600
agent-browser click '[data-noeud=demo_MotDePasse] label:has(input)'
agent-browser click '[data-noeud=demo_Interrupteur] label'
agent-browser click '[data-noeud=demo_GestionConsentement] button:last-child'
agent-browser eval '(() => {
  const tests=["[data-noeud=demo_Accordeon] [aria-expanded=true]","[data-noeud=demo_MotDePasse] input[type=text]","[data-noeud=demo_Interrupteur] input:checked"]
  if(document.querySelector("dialog[open]")||tests.some(s=>!document.querySelector(s))||!document.querySelector("[data-noeud=demo_GestionConsentement]").innerText.includes("Accord enregistré")) throw Error("Interaction absente")
  return tests
})()'
agent-browser errors
test -z "$(agent-browser errors)"
