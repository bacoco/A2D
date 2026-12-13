#!/bin/sh
# Question 1 : mesure les trois vues dans un vrai navigateur (agent-browser, fenêtre 1440 × 900), puis les compare.
# Usage : sh scripts/mesurer.sh     (le serveur `npm run dev` doit tourner sur le port 5185)
cd "$(dirname "$0")/.." || exit 1
export AGENT_BROWSER_SESSION=a2dsfr-jonction
agent-browser set viewport 1440 900 >/dev/null 2>&1
for vue in direct a2ui variantes; do
  agent-browser open "http://localhost:5185/?vue=$vue" >/dev/null 2>&1
  agent-browser wait 1500 >/dev/null 2>&1
  # `eval` rend une chaîne JSON entre guillemets : on la décode et on la range joliment.
  agent-browser eval "$(cat scripts/mesurer.js)" 2>&1 \
    | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(JSON.stringify(JSON.parse(JSON.parse(s)),null,1)+"\n"))' \
    > "sorties/mesures-$vue.json" || { echo "échec de la mesure de la vue $vue"; exit 1; }
  agent-browser eval "window.scrollTo(0,0)" >/dev/null 2>&1
  agent-browser screenshot --full "$PWD/sorties/capture-$vue-1440.png" >/dev/null 2>&1
  echo "vue $vue : $(node -e 'const m=require("./sorties/mesures-'$vue'.json");console.log(m.mesures.length+" mesures, "+m.nbHotes+" éléments hôtes, main "+m.main.largeur+" × "+m.main.hauteur+" px, JS du DSFR démarré : "+m.dsfrJs)')"
done
# Parade « CSS seule », essayée pour mémoire sur la vue « variantes » (la dernière ouverte) : on recopie la règle de
# gouttière du DSFR en visant l'élément hôte, puis on relit le padding des colonnes.
CSS_SEULE=$(agent-browser eval "(() => { const s = document.createElement('style'); s.textContent = '.fr-grid-row--gutters > [style*=contents] > [class^=fr-col-] { padding: 0.75rem }'; document.head.append(s); const c = [...document.querySelectorAll('main .fr-grid-row [class^=fr-col-]')]; return c.map(e => e.parentElement.tagName.toLowerCase() + ' > ' + e.className + ' : padding ' + getComputedStyle(e).padding + ', hauteur ' + e.getBoundingClientRect().height + ' px').join(' ; '); })()" 2>&1)
{ node scripts/comparer.mjs; echo; echo "=== Parade « CSS seule » essayée sur « variantes » (règle de gouttière recopiée, visant l'élément hôte) ==="; echo "    $CSS_SEULE"; } | tee sorties/03-ecarts-mesures.txt
