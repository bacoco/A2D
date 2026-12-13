// Essai de types (question 5), vérifié par `npx tsc --noEmit` : ce fichier n'est pas chargé par l'application.
// Chaque « @ts-expect-error » prouve que la propriété omise est OBLIGATOIRE d'après les types de react-dsfr 1.36.2 :
// si elle était facultative, tsc signalerait une directive inutile et échouerait.
// Les lignes sans directive prouvent qu'un jeu de propriétés purement JSON suffit.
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
import { Alert } from "@codegouvfr/react-dsfr/Alert";
import { Tabs } from "@codegouvfr/react-dsfr/Tabs";
import { Card } from "@codegouvfr/react-dsfr/Card";
import { Breadcrumb } from "@codegouvfr/react-dsfr/Breadcrumb";
import { Pagination } from "@codegouvfr/react-dsfr/Pagination";

export const jsonSuffit = [
    <Button linkProps={{ href: "/x" }}>lien</Button>,
    <Button>sans onClick</Button>,
    <ButtonsGroup buttons={[{ children: "a" }]} />,
    <Input label="Nom" />,
    <SelectNext label="x" options={[{ value: "a", label: "A" }]} />,
    <Table data={[["a", "b"]]} />,
    <Badge>x</Badge>,
    <Tag>x</Tag>,
    <Alert severity="info" title="t" />,
    <Alert severity="info" small description="d" />,
    <Tabs tabs={[{ label: "a", content: "texte" }]} />,
    <Card title="t" />,
    <Breadcrumb segments={[{ label: "a", linkProps: { href: "/a" } }]} currentPageLabel="b" />
];

export const obligatoires = [
    // @ts-expect-error Pagination : la fonction getPageLinkProps est obligatoire
    <Pagination count={3} />,
    // @ts-expect-error Select (ancien) : nativeSelectProps est obligatoire
    <Select label="x"><option>a</option></Select>,
    // @ts-expect-error Checkbox : options[].nativeInputProps est obligatoire
    <Checkbox options={[{ label: "a" }]} />,
    // @ts-expect-error RadioButtons : options[].nativeInputProps est obligatoire
    <RadioButtons options={[{ label: "a" }]} />,
    // @ts-expect-error Tabs contrôlés : onTabChange (fonction) et children sont obligatoires
    <Tabs selectedTabId="a" tabs={[{ tabId: "a", label: "a" }]} />,
    // @ts-expect-error Breadcrumb : segments[].linkProps est obligatoire
    <Breadcrumb segments={[{ label: "a" }]} currentPageLabel="b" />,
    // @ts-expect-error Card : enlargeLink exige linkProps
    <Card title="t" enlargeLink />,
    // @ts-expect-error Alert : severity est obligatoire
    <Alert title="t" />,
    // @ts-expect-error Alert non « small » : title est obligatoire
    <Alert severity="info" description="d" />,
    // @ts-expect-error Button : icône seule exige title
    <Button iconId="fr-icon-search-line" />,
    // @ts-expect-error Button : linkProps et onClick s'excluent
    <Button linkProps={{ href: "/x" }} onClick={() => {}}>x</Button>,
    // @ts-expect-error Input : label est obligatoire
    <Input />,
    // @ts-expect-error SelectNext : l'état de réussite s'écrit "valid" (et non "success" comme dans Select, Input, Checkbox)
    <SelectNext label="x" options={[{ value: "a", label: "A" }]} state="success" />,
    <SelectNext label="x" options={[{ value: "a", label: "A" }]} state="valid" />,
    // @ts-expect-error Card : imageUrl exige imageAlt
    <Card title="t" imageUrl="/x.png" />,
    // @ts-expect-error ButtonsGroup : au moins un bouton
    <ButtonsGroup buttons={[]} />,
    // @ts-expect-error Badge : sévérité inconnue
    <Badge severity="danger">x</Badge>
];
