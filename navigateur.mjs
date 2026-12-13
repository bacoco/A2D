// Ne transmettre au navigateur que les variables nécessaires à la session locale.
export function environnement(){
  const noms=['PATH','HOME','USERPROFILE','LOCALAPPDATA','APPDATA','SystemRoot','TEMP','TMP',
    'DISPLAY','WAYLAND_DISPLAY','XDG_RUNTIME_DIR','XDG_CACHE_HOME','XAUTHORITY','DBUS_SESSION_BUS_ADDRESS']
  return Object.fromEntries(noms.filter(k=>process.env[k]).map(k=>[k,process.env[k]]))
}

export const commande='node_modules/agent-browser/bin/agent-browser.js'
