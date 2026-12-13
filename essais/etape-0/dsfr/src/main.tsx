import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { startReactDsfr } from "@codegouvfr/react-dsfr/spa";
import { Planche } from "./Planche";

// Charge le JavaScript du DSFR (import dynamique de dsfr.module) et règle le thème clair/sombre.
startReactDsfr({ defaultColorScheme: "light" });

createRoot(document.getElementById("root")!).render(
    <StrictMode>
        <Planche />
    </StrictMode>
);
