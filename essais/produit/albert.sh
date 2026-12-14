#!/bin/sh
set -eu
export AGENT_BROWSER_SESSION=a2dsfr-produit
agent-browser open http://127.0.0.1:5187/
agent-browser wait textarea
envoyer(){
  echo "$1"
  avant=$(agent-browser eval 'document.querySelectorAll(".assistant").length')
  agent-browser fill '.conversation textarea' "$1"
  agent-browser click '.conversation button.envoi'
  # Le bouton Envoyer reste désactivé tant que la saisie est vide : on attend la nouvelle réponse.
  for i in $(seq 1 150); do
    if [ "$(agent-browser eval 'document.querySelectorAll(".assistant").length>'"$avant"'&&!document.querySelector(".conversation").textContent.includes("Réponse en cours")')" = true ]; then
      agent-browser get text '.assistant:last-child'
      return
    fi
    sleep 1
  done
  exit 1
}
envoyer 'Crée un écran avec un titre de niveau 1 « Mes démarches » et un paragraphe « Retrouvez vos dossiers. » uniquement.'
agent-browser get text main
test "$(agent-browser get text 'main h1')" = 'Mes démarches'
agent-browser eval 'window.voisin=document.querySelector("main p");true'
envoyer 'Remplace uniquement le titre par « Mes demandes ».'
test "$(agent-browser get text 'main h1')" = 'Mes demandes'
test "$(agent-browser eval 'window.voisin===document.querySelector("main p") && window.voisin.textContent==="Retrouvez vos dossiers."')" = true
agent-browser get text main
echo 'Même paragraphe, même nœud.'
