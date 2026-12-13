// État d'un groupe d'onglets, lu dans le DOM : onglet marqué sélectionné, panneau réellement visible, prise en charge par le JS du DSFR.
(id => {
    const racine = document.getElementById(id);
    if (!racine) return { groupe: id, present: false };
    const boutons = [...racine.querySelectorAll(".fr-tabs__tab")];
    const panneaux = [...racine.querySelectorAll(".fr-tabs__panel")];
    return {
        groupe: id,
        present: true,
        onglets: boutons.map(b => b.textContent.trim()),
        selectionne: boutons.filter(b => b.getAttribute("aria-selected") === "true").map(b => b.textContent.trim()),
        panneauxVisibles: panneaux
            .filter(p => p.classList.contains("fr-tabs__panel--selected") && p.checkVisibility({ visibilityProperty: true }))
            .map(p => p.textContent.trim()),
        ongletsPrisEnChargeParLeJsDsfr: boutons.filter(b => b.hasAttribute("data-fr-js-tab-button")).length,
        racinePriseEnCharge: racine.hasAttribute("data-fr-js-tabs-group")
    };
})
