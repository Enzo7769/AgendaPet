import { createMemo, createSignal, For, Show } from "solid-js";
import { formatMonth, getDatePart, getToday } from "../../../shared/dates.js";
import { recordDefinitions } from "../../../shared/definitions.js";
import { Icon } from "../components/Icon.jsx";
import { PageHeader } from "../components/PageHeader.jsx";
import { RecordCard } from "../components/RecordCard.jsx";
import { groupItems } from "../lib/groups.js";
import { listRecords } from "../state/petStore.js";

// La línea de tiempo cuelga de la correa del perro, del mismo color de su collar.
export function HistoryPage(props) {
  const [selectedType, setSelectedType] = createSignal(null);
  const [searchText, setSearchText] = createSignal("");

  const entries = createMemo(() => recordDefinitions
    .flatMap((definition) => listRecords(props.pet.id, definition).map((record) => ({ definition, record, date: getDatePart(record[definition.dateField]) })))
    .filter((entry) => entry.date <= getToday())
    .sort((first, second) => second.date.localeCompare(first.date)));
  const availableDefinitions = () => recordDefinitions.filter((definition) => entries().some((entry) => entry.definition === definition));
  const months = createMemo(() => {
    const wantedText = searchText().trim().toLocaleLowerCase("es");
    const visibleEntries = entries().filter(({ definition, record }) => (!selectedType() || definition.type === selectedType())
      && (!wantedText || definition.fields.some((field) => String(record[field.name] ?? "").toLocaleLowerCase("es").includes(wantedText))));
    return groupItems(visibleEntries, (entry) => formatMonth(entry.date));
  });

  return (
    <main class={`page page-top page-narrow collar-${props.pet.collarColor ?? "azul"}`}>
      <PageHeader pet={props.pet} title="Historial completo" />
      <Show when={entries().length > 0} fallback={<p class="empty">Todavía no hay nada anotado. Usa el botón "Anotar" para empezar.</p>}>
        <div class="field"><label for="history-search">Buscar</label><input id="history-search" type="search" placeholder="Ej: cadera, vómito, nombre del remedio" value={searchText()} onInput={(event) => setSearchText(event.currentTarget.value)} /></div>
        <div class="filter-row" role="group" aria-label="Mostrar solo">
          <button type="button" class="option-chip" aria-pressed={!selectedType()} onClick={() => setSelectedType(null)}>Todo</button>
          <For each={availableDefinitions()}>{(definition) => <button type="button" class="option-chip" aria-pressed={selectedType() === definition.type} onClick={() => setSelectedType(definition.type)}>{definition.title}</button>}</For>
        </div>
        <For each={months()} fallback={<p class="empty">No encontramos nada con eso.</p>}>
          {(month) => (
            <section class="leash">
              <h2>{month.name}</h2>
              <ol>
                <For each={month.items}>
                  {(entry) => <li><span class="leash-icon" title={entry.definition.singular}><Icon name={entry.definition.icon} size={20} /></span><div><p class="leash-type">{entry.definition.singular}</p><RecordCard definition={entry.definition} record={entry.record} /></div></li>}
                </For>
              </ol>
            </section>
          )}
        </For>
      </Show>
    </main>
  );
}
