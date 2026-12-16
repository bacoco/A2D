// Ce premier essai accepte uniquement les boutons simples du catalogue.
export const champRetouchable=c=>c?.component==='Bouton'&&typeof c.libelle==='string'?'libelle':undefined
