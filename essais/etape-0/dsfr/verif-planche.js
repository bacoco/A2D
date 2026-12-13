// Vérification dans le navigateur (agent-browser eval) : la planche est-elle réellement stylée par le DSFR ?
// Renvoie un objet JSON ; "echecs" doit être vide.
(async () => {
    await document.fonts.ready;
    const echecs = [];
    const verifier = (ok, message) => { if (!ok) echecs.push(message); return ok; };
    const style = (el, pseudo) => getComputedStyle(el, pseudo);
    const section = nom => document.querySelector(`[data-lot1="${nom}"]`);

    // Pour chacun des 18 composants : le sélecteur DSFR attendu dans sa section, et une propriété calculée qui prouve que la feuille s'applique.
    const attendus = [
        ["Page", "main.fr-container", el => style(el).maxWidth, v => v !== "none"],
        ["Titre", "h1.fr-h1", el => style(el).fontWeight + " " + style(el).fontSize, v => v === "700 40px"],
        ["Texte", "p.fr-text--lead", el => style(el).fontSize, v => v === "20px"],
        ["Bouton", "button.fr-btn", el => style(el).backgroundColor, v => v === "rgb(0, 0, 145)"],
        ["Groupe de boutons", "ul.fr-btns-group.fr-btns-group--inline", el => el.querySelectorAll(".fr-btn").length, v => v === 3],
        ["Lien", "a.fr-link", el => style(el).color, v => v === "rgb(0, 0, 145)"],
        ["Champ de saisie", ".fr-input-group input.fr-input", el => style(el).boxShadow, v => v !== "none"],
        ["Liste déroulante", ".fr-select-group select.fr-select", el => style(el).appearance, v => v === "none"],
        ["Case à cocher", ".fr-checkbox-group input[type=checkbox]", el => style(el).opacity, v => v === "0"],
        ["Bouton radio", ".fr-radio-group input[type=radio]", el => style(el).opacity, v => v === "0"],
        ["Tableau", ".fr-table table", el => style(el.querySelector("thead th")).fontWeight, v => v === "700"],
        ["Badge", ".fr-badge.fr-badge--success", el => style(el).textTransform, v => v === "uppercase"],
        ["Tag", ".fr-tag", el => style(el).borderRadius, v => v !== "0px"],
        ["Alerte", ".fr-alert.fr-alert--error", el => style(el, "::before").backgroundColor, v => v !== "rgba(0, 0, 0, 0)"],
        ["Onglet", ".fr-tabs .fr-tabs__tab[aria-selected=true]", el => style(el).backgroundColor, v => v !== "rgba(0, 0, 0, 0)"],
        ["Carte", ".fr-card .fr-card__title", el => style(el).fontWeight, v => v === "700"],
        ["Fil d'Ariane", "nav.fr-breadcrumb .fr-breadcrumb__link[aria-current=page]", el => style(el).fontSize, v => v === "12px"],
        ["Pagination", "nav.fr-pagination .fr-pagination__link[aria-current=true]", el => style(el).backgroundColor, v => v === "rgb(0, 0, 145)"]
    ];
    const composants = attendus.map(([nom, selecteur, mesure, test]) => {
        const s = section(nom);
        const el = nom === "Page" ? document.querySelector(selecteur) : s && s.querySelector(selecteur);
        const valeur = el ? mesure(el) : null;
        const ok = verifier(!!s && !!el && test(valeur), `${nom} : ${selecteur} → ${valeur}`);
        return { nom, selecteur, valeurCalculee: valeur, ok };
    });

    // Polices : familles déclarées, celles réellement chargées, et la famille calculée du texte.
    const polices = [...document.fonts].map(f => `${f.family} ${f.weight} ${f.style} : ${f.status}`);
    const chargees = polices.filter(p => p.endsWith(": loaded"));
    verifier(chargees.some(p => p.includes("Marianne")), "aucune police Marianne chargée");
    verifier(chargees.some(p => p.includes("Spectral")), "aucune police Spectral chargée");
    const fichiersPolices = performance.getEntriesByType("resource").filter(r => /\.woff2?$/.test(r.name))
        .map(r => r.name.replace(location.origin, "")); // leur taille se lit dans la sortie de vite build
    verifier(fichiersPolices.length > 0, "aucun fichier de police téléchargé");

    // Icônes : le masque de l'icône du lien pointe-t-il vers un SVG qui se charge ?
    const lienIcone = document.querySelector('[data-essai="icone"]');
    const masque = style(lienIcone, "::after").maskImage || style(lienIcone, "::after").webkitMaskImage;
    const url = (/url\("?([^")]+)"?\)/.exec(masque) || [])[1];
    let icone = { masque: masque.slice(0, 80), statut: null, type: null, largeur: style(lienIcone, "::after").width };
    if (url) { const r = await fetch(url); icone.statut = r.status; icone.type = r.headers.get("content-type"); }
    verifier(icone.statut === 200 && /svg/.test(icone.type || ""), "icône du lien non chargée : " + JSON.stringify(icone));

    // Grille : fr-col-3 / fr-col-3 / fr-col-6 doivent mesurer 25 % / 25 % / 50 % de la rangée.
    const colonnes = [...document.querySelectorAll('[data-essai="colonne"]')].map(c => Math.round(c.getBoundingClientRect().width));
    verifier(colonnes.length === 3 && Math.abs(colonnes[2] - 2 * colonnes[0]) <= 1, "grille : " + colonnes.join("/"));

    return {
        url: location.href,
        fenetre: `${innerWidth}x${innerHeight}`,
        sections: document.querySelectorAll("[data-lot1]").length,
        composants,
        policeDuCorps: style(document.body).fontFamily,
        policeTexteAlt: style(document.querySelector('[data-essai="spectral"]')).fontFamily,
        policesChargees: chargees,
        policesDeclareesNonChargees: polices.length - chargees.length,
        fichiersPolices,
        icone,
        largeurConteneur: Math.round(document.querySelector("main.fr-container").getBoundingClientRect().width),
        colonnes,
        dsfrJs: { version: window.dsfr && window.dsfr.version, demarre: document.documentElement.getAttribute("data-fr-js"), theme: document.documentElement.getAttribute("data-fr-scheme") },
        echecs
    };
})()
