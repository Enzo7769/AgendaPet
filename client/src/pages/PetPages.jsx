import { Match, Show, Switch } from "solid-js";
import { findDefinitionBySlug } from "../../../shared/definitions.js";
import { findPet } from "../state/petStore.js";
import { route } from "../state/router.js";
import { HistoryPage } from "./HistoryPage.jsx";
import { PetPage } from "./PetPage.jsx";
import { SectionPage } from "./SectionPage.jsx";
import { VetSummaryPage } from "./VetSummaryPage.jsx";

export function PetPages() {
  const pet = () => findPet(route().petId);
  const definition = () => findDefinitionBySlug(route().section);
  return (
    <Show when={pet()} fallback={<main class="page page-top"><h1>Esta ficha ya no existe</h1><a href="#inicio" class="text-link">Volver al inicio</a></main>}>
      <Switch fallback={<PetPage pet={pet()} />}>
        <Match when={route().section === "historial"}><HistoryPage pet={pet()} /></Match>
        <Match when={route().section === "resumen"}><VetSummaryPage pet={pet()} /></Match>
        <Match when={definition()} keyed>{(currentDefinition) => <SectionPage pet={pet()} definition={currentDefinition} />}</Match>
      </Switch>
    </Show>
  );
}
