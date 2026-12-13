// Question 4 : les composants qui dépendent du JavaScript du DSFR marchent-ils
// quand on les ajoute ou les retire après le premier rendu ?
import { useState } from "react";
import { fr } from "@codegouvfr/react-dsfr";
import { Button } from "@codegouvfr/react-dsfr/Button";
import { Tabs } from "@codegouvfr/react-dsfr/Tabs";
import { Accordion } from "@codegouvfr/react-dsfr/Accordion";

export function Dynamique() {
    const [nbOnglets, setNbOnglets] = useState(2);
    const [tardif, setTardif] = useState(false);
    const [choisi, setChoisi] = useState("c1");
    const [nbControles, setNbControles] = useState(2);

    return (
        <section data-essai="dynamique">
            <h2 className={fr.cx("fr-h4")}>Rendu dynamique (question 4)</h2>
            <Button id="ajouter-onglet" size="small" priority="secondary" onClick={() => setNbOnglets(n => n + 1)}>
                Ajouter un onglet au groupe A
            </Button>{" "}
            <Button id="retirer-onglet" size="small" priority="secondary" onClick={() => setNbOnglets(n => Math.max(1, n - 1))}>
                Retirer un onglet du groupe A
            </Button>{" "}
            <Button id="basculer-tardif" size="small" priority="secondary" onClick={() => setTardif(v => !v)}>
                Monter / démonter le groupe B et l'accordéon
            </Button>{" "}
            <Button id="ajouter-controle" size="small" priority="secondary" onClick={() => setNbControles(n => n + 1)}>
                Ajouter un onglet au groupe C
            </Button>

            <h3 className={fr.cx("fr-h6", "fr-mt-3w")}>Groupe A — onglets non contrôlés (bascule faite par le JS du DSFR)</h3>
            <Tabs
                id="groupe-a"
                tabs={Array.from({ length: nbOnglets }, (_, i) => ({
                    label: `A${i + 1}`,
                    content: <p data-contenu={`A${i + 1}`}>Contenu A{i + 1}</p>
                }))}
            />

            {tardif && (
                <div data-essai="tardif">
                    <h3 className={fr.cx("fr-h6", "fr-mt-3w")}>Groupe B — monté après le premier rendu</h3>
                    <Tabs
                        id="groupe-b"
                        tabs={[
                            { label: "B1", content: <p data-contenu="B1">Contenu B1</p> },
                            { label: "B2", content: <p data-contenu="B2">Contenu B2</p> }
                        ]}
                    />
                    <Accordion id="accordeon-tardif" label="Accordéon monté après coup">
                        <p data-contenu="accordeon">Contenu de l'accordéon</p>
                    </Accordion>
                </div>
            )}

            <h3 className={fr.cx("fr-h6", "fr-mt-3w")}>Groupe C — onglets contrôlés (bascule faite par React)</h3>
            <Tabs
                id="groupe-c"
                selectedTabId={choisi}
                onTabChange={setChoisi}
                tabs={Array.from({ length: nbControles }, (_, i) => ({ tabId: `c${i + 1}`, label: `C${i + 1}` }))}
            >
                <p data-contenu="C">Contenu de {choisi}</p>
            </Tabs>
        </section>
    );
}
