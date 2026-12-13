// Planche rudimentaire : les 18 composants du lot 1, chacun sous son nom.
// Chaque section porte data-lot1="<nom>" pour que verif.js puisse les compter dans le navigateur.
import { useState, type ReactNode } from "react";
import { fr } from "@codegouvfr/react-dsfr";
import { Button } from "@codegouvfr/react-dsfr/Button";
import { ButtonsGroup } from "@codegouvfr/react-dsfr/ButtonsGroup";
import { Input } from "@codegouvfr/react-dsfr/Input";
import { Select } from "@codegouvfr/react-dsfr/Select";
import { Select as SelectNext } from "@codegouvfr/react-dsfr/SelectNext";
import { Checkbox } from "@codegouvfr/react-dsfr/Checkbox";
import { RadioButtons } from "@codegouvfr/react-dsfr/RadioButtons";
import { Table } from "@codegouvfr/react-dsfr/Table";
import { Badge } from "@codegouvfr/react-dsfr/Badge";
import { Tag } from "@codegouvfr/react-dsfr/Tag";
import { TagsGroup } from "@codegouvfr/react-dsfr/TagsGroup";
import { Alert } from "@codegouvfr/react-dsfr/Alert";
import { Tabs } from "@codegouvfr/react-dsfr/Tabs";
import { Card } from "@codegouvfr/react-dsfr/Card";
import { Breadcrumb } from "@codegouvfr/react-dsfr/Breadcrumb";
import { Pagination } from "@codegouvfr/react-dsfr/Pagination";
import { Dynamique } from "./Dynamique";

function Section(props: { nom: string; source: string; children: ReactNode }) {
    return (
        <section data-lot1={props.nom} className={fr.cx("fr-mb-6w")}>
            <h2 className={fr.cx("fr-h4", "fr-mb-1w")}>{props.nom}</h2>
            <p className={fr.cx("fr-text--xs", "fr-mb-2w")}>
                <code>{props.source}</code>
            </p>
            {props.children}
        </section>
    );
}

export function Planche() {
    const [texte, setTexte] = useState("Dupont");
    const [region, setRegion] = useState("");
    const [cases, setCases] = useState<string[]>(["courriel"]);
    const [radio, setRadio] = useState("oui");
    const [page, setPage] = useState(2);

    return (
        // 1. Page : pas de composant React, seulement la classe fr-container.
        <main className={fr.cx("fr-container", "fr-my-4w")}>
            <Section nom="Page" source='<main className="fr-container"> — classes, pas de composant'>
                <p>
                    Cette page entière est le conteneur <code>fr-container</code>. Planche d'essai, projet
                    non officiel.
                </p>
            </Section>

            <Section nom="Titre" source="classes fr-h1 … fr-h6, fr-display--xs … xl">
                <h1 className={fr.cx("fr-h1")}>Titre fr-h1</h1>
                <p className={fr.cx("fr-h3")}>Paragraphe stylé en fr-h3</p>
                <h6 className={fr.cx("fr-h6")}>Titre fr-h6</h6>
            </Section>

            <Section nom="Texte" source="classes fr-text--lead, --xl, --lg, --md, --sm, --xs, --bold, --alt">
                <p className={fr.cx("fr-text--lead")}>Texte fr-text--lead</p>
                <p className={fr.cx("fr-text--lg")}>Texte fr-text--lg</p>
                <p>Texte courant (md)</p>
                <p className={fr.cx("fr-text--sm", "fr-text--bold")}>Texte fr-text--sm fr-text--bold</p>
                <p className={fr.cx("fr-text--alt")} data-essai="spectral">
                    Texte fr-text--alt (police Spectral)
                </p>
            </Section>

            <Section nom="Bouton" source="@codegouvfr/react-dsfr/Button">
                {(["primary", "secondary", "tertiary", "tertiary no outline"] as const).map(priority => (
                    <Button key={priority} priority={priority} className={fr.cx("fr-mr-1w")}>
                        {priority}
                    </Button>
                ))}
                <Button size="small" className={fr.cx("fr-mr-1w")}>
                    small
                </Button>
                <Button size="large" className={fr.cx("fr-mr-1w")}>
                    large
                </Button>
                <Button iconId="fr-icon-checkbox-circle-line" iconPosition="right" className={fr.cx("fr-mr-1w")}>
                    avec icône
                </Button>
                <Button iconId="fr-icon-search-line" title="Icône seule" className={fr.cx("fr-mr-1w")} />
                <Button disabled className={fr.cx("fr-mr-1w")}>
                    désactivé
                </Button>
                <Button linkProps={{ href: "#bouton-lien" }}>bouton-lien (linkProps)</Button>
            </Section>

            <Section nom="Groupe de boutons" source="@codegouvfr/react-dsfr/ButtonsGroup">
                <ButtonsGroup
                    inlineLayoutWhen="always"
                    alignment="left"
                    buttons={[
                        { children: "Valider" },
                        { children: "Enregistrer le brouillon", priority: "secondary" },
                        { children: "Annuler", priority: "tertiary", linkProps: { href: "#annuler" } }
                    ]}
                />
            </Section>

            <Section nom="Lien" source='<a className="fr-link"> — classes, pas de composant'>
                <a className={fr.cx("fr-link")} href="#lien">
                    Lien simple
                </a>{" "}
                <a className={fr.cx("fr-link", "fr-link--sm")} href="#lien">
                    Lien petit
                </a>{" "}
                <a
                    className={fr.cx("fr-link", "fr-link--lg", "fr-icon-arrow-right-line", "fr-link--icon-right")}
                    href="#lien"
                    data-essai="icone"
                >
                    Lien grand avec icône
                </a>
            </Section>

            <Section nom="Champ de saisie" source="@codegouvfr/react-dsfr/Input">
                <div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
                    <div className={fr.cx("fr-col-4")}>
                        <Input
                            label="Nom"
                            hintText="Texte d'aide"
                            nativeInputProps={{ value: texte, onChange: e => setTexte(e.target.value), name: "nom" }}
                        />
                    </div>
                    <div className={fr.cx("fr-col-4")}>
                        <Input
                            label="Courriel"
                            state="error"
                            stateRelatedMessage="Format attendu : nom@domaine.fr"
                            nativeInputProps={{ type: "email", defaultValue: "pas-un-courriel" }}
                        />
                    </div>
                    <div className={fr.cx("fr-col-4")}>
                        <Input label="Commentaire" textArea nativeTextAreaProps={{ rows: 2 }} />
                    </div>
                </div>
            </Section>

            <Section nom="Liste déroulante" source="@codegouvfr/react-dsfr/SelectNext (options en données) ou /Select (enfants <option>)">
                <div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
                    <div className={fr.cx("fr-col-6")}>
                        <SelectNext
                            label="Région (SelectNext)"
                            placeholder="Choisir une région"
                            options={[
                                { value: "bre", label: "Bretagne" },
                                { value: "occ", label: "Occitanie" }
                            ]}
                            nativeSelectProps={{ value: region, onChange: e => setRegion(e.target.value) }}
                        />
                    </div>
                    <div className={fr.cx("fr-col-6")}>
                        <Select label="Statut (Select)" state="success" stateRelatedMessage="Choix valide" nativeSelectProps={{ defaultValue: "ouvert" }}>
                            <option value="ouvert">Ouvert</option>
                            <option value="clos">Clos</option>
                        </Select>
                    </div>
                </div>
            </Section>

            <Section nom="Case à cocher" source="@codegouvfr/react-dsfr/Checkbox (un groupe : legend + options)">
                <Checkbox
                    legend="Moyens de contact"
                    orientation="horizontal"
                    options={["courriel", "téléphone", "courrier"].map(valeur => ({
                        label: valeur,
                        nativeInputProps: {
                            name: "contact",
                            value: valeur,
                            checked: cases.includes(valeur),
                            onChange: e =>
                                setCases(e.target.checked ? [...cases, valeur] : cases.filter(v => v !== valeur))
                        }
                    }))}
                />
            </Section>

            <Section nom="Bouton radio" source="@codegouvfr/react-dsfr/RadioButtons (un groupe : legend + options)">
                <RadioButtons
                    legend="Dossier complet ?"
                    name="complet"
                    orientation="horizontal"
                    options={["oui", "non"].map(valeur => ({
                        label: valeur,
                        nativeInputProps: { value: valeur, checked: radio === valeur, onChange: () => setRadio(valeur) }
                    }))}
                />
            </Section>

            <Section nom="Tableau" source="@codegouvfr/react-dsfr/Table">
                <Table
                    caption="Dossiers en cours"
                    headers={["Nº", "Demandeur", "État"]}
                    data={[
                        ["2026-001", "Mme Martin", <Badge key="b" severity="success" small>Accepté</Badge>],
                        ["2026-002", "M. Bernard", <Badge key="b" severity="warning" small>À compléter</Badge>]
                    ]}
                />
            </Section>

            <Section nom="Badge" source="@codegouvfr/react-dsfr/Badge">
                {(["success", "info", "warning", "error", "new"] as const).map(severity => (
                    <Badge key={severity} severity={severity} as="span" className={fr.cx("fr-mr-1w")}>
                        {severity}
                    </Badge>
                ))}
                <Badge as="span" className={fr.cx("fr-mr-1w")}>
                    sans sévérité
                </Badge>
                <Badge as="span" severity="info" small noIcon>
                    small, noIcon
                </Badge>
            </Section>

            <Section nom="Tag" source="@codegouvfr/react-dsfr/Tag (et /TagsGroup)">
                <Tag as="span" className={fr.cx("fr-mr-1w")}>
                    simple
                </Tag>
                <Tag as="span" small className={fr.cx("fr-mr-1w")}>
                    small
                </Tag>
                <Tag as="span" iconId="fr-icon-map-pin-2-line" className={fr.cx("fr-mr-1w")}>
                    avec icône
                </Tag>
                <Tag linkProps={{ href: "#tag" }} className={fr.cx("fr-mr-1w")}>
                    cliquable (lien)
                </Tag>
                <Tag pressed nativeButtonProps={{ type: "button" }} className={fr.cx("fr-mr-1w")}>
                    sélectionnable
                </Tag>
                <Tag dismissible nativeButtonProps={{ type: "button" }}>
                    supprimable
                </Tag>
                <TagsGroup className={fr.cx("fr-mt-2w")} tags={[{ children: "groupe 1" }, { children: "groupe 2" }]} />
            </Section>

            <Section nom="Alerte" source="@codegouvfr/react-dsfr/Alert">
                {(["info", "success", "warning", "error"] as const).map(severity => (
                    <Alert
                        key={severity}
                        severity={severity}
                        title={`Alerte ${severity}`}
                        description="Description de l'alerte."
                        className={fr.cx("fr-mb-2w")}
                    />
                ))}
                <Alert severity="info" small closable description="Petite alerte refermable (small, closable)." />
            </Section>

            <Section nom="Onglet" source="@codegouvfr/react-dsfr/Tabs">
                <Tabs
                    label="Onglets de la planche"
                    tabs={[
                        { label: "Onglet 1", iconId: "fr-icon-file-line", content: <p>Contenu de l'onglet 1</p> },
                        { label: "Onglet 2", content: <p>Contenu de l'onglet 2</p> },
                        { label: "Désactivé", disabled: true, content: <p>Invisible</p> }
                    ]}
                />
            </Section>

            <Section nom="Carte" source="@codegouvfr/react-dsfr/Card">
                <div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
                    <div className={fr.cx("fr-col-4")}>
                        <Card
                            title="Carte avec lien étendu"
                            desc="Toute la carte est cliquable (enlargeLink)."
                            linkProps={{ href: "#carte" }}
                            enlargeLink
                            start={<Badge severity="new" small>Nouveau</Badge>}
                            detail="Détail"
                        />
                    </div>
                    <div className={fr.cx("fr-col-8")}>
                        <Card
                            title="Carte horizontale sans lien"
                            titleAs="h4"
                            desc="Avec pied (footer), fond gris, sans bordure."
                            horizontal
                            size="small"
                            grey
                            border={false}
                            footer={<Button priority="secondary" size="small">Ouvrir</Button>}
                        />
                    </div>
                </div>
            </Section>

            <Section nom="Fil d'Ariane" source="@codegouvfr/react-dsfr/Breadcrumb">
                <Breadcrumb
                    homeLinkProps={{ href: "#accueil" }}
                    segments={[{ label: "Dossiers", linkProps: { href: "#dossiers" } }]}
                    currentPageLabel="Dossier 2026-001"
                />
            </Section>

            <Section nom="Pagination" source="@codegouvfr/react-dsfr/Pagination">
                <Pagination
                    count={12}
                    defaultPage={page}
                    showFirstLast
                    getPageLinkProps={n => ({
                        href: `#page-${n}`,
                        onClick: () => setPage(n)
                    })}
                />
                <p className={fr.cx("fr-text--sm")} data-essai="page-courante">
                    Page courante (état React) : {page}
                </p>
            </Section>

            <hr />
            <section data-essai="mise-en-page" className={fr.cx("fr-mb-6w")}>
                <h2 className={fr.cx("fr-h4")}>Mise en page (hors lot 1) : classes seulement</h2>
                <div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
                    {(["fr-col-3", "fr-col-3", "fr-col-6"] as const).map((col, i) => (
                        <div key={i} className={fr.cx(col)} data-essai="colonne">
                            <div className={fr.cx("fr-p-2w")} style={{ background: fr.colors.decisions.background.alt.blueFrance.default }}>
                                {col}
                            </div>
                        </div>
                    ))}
                </div>
            </section>

            <Dynamique />
        </main>
    );
}
