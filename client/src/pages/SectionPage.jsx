import { createMemo, For, Show } from "solid-js";
import { isExamDone } from "../../../shared/agenda.js";
import { addDays, getToday } from "../../../shared/dates.js";
import { Icon } from "../components/Icon.jsx";
import { LineChart } from "../components/LineChart.jsx";
import { PageHeader } from "../components/PageHeader.jsx";
import { RecordCard } from "../components/RecordCard.jsx";
import { formatMoney } from "../lib/format.js";
import { listRecords } from "../state/petStore.js";
import { openSheet } from "../state/sheets.js";

const measurementCharts = [
  { name: "weightKg", title: "Peso", unit: "kg" },
  { name: "heightCm", title: "Estatura", unit: "cm" },
];

const pendingRules = {
  exams: (record) => !isExamDone(record),
  appointments: (record) => !record.completed,
};

function buildPoints(records, fieldName) {
  const valueByDate = new Map([...records].reverse().filter((record) => record[fieldName]).map((record) => [record.date, record[fieldName]]));
  return [...valueByDate].map(([date, value]) => ({ date, value }));
}

export function SectionPage(props) {
  const records = createMemo(() => listRecords(props.pet.id, props.definition));
  const groups = createMemo(() => {
    const isPending = pendingRules[props.definition.type];
    if (!isPending) return [{ name: null, records: records() }];
    return [
      { name: "Pendientes", records: records().filter(isPending) },
      { name: "Hechos", records: records().filter((record) => !isPending(record)) },
    ].filter((group) => group.records.length > 0);
  });
  const yearlyCost = createMemo(() => {
    const oneYearAgo = addDays(getToday(), -365);
    return records().filter((record) => record.cost && record[props.definition.dateField] >= oneYearAgo).reduce((total, record) => total + record.cost, 0);
  });
  const addRecord = () => openSheet({ kind: "record", recordType: props.definition.type, petId: props.pet.id });

  return (
    <main class={`page page-top page-narrow collar-${props.pet.collarColor ?? "azul"}`}>
      <PageHeader pet={props.pet} title={props.definition.title} />
      <button type="button" class="button button-main" onClick={addRecord}><Icon name="plus" size={20} />{props.definition.addLabel}</button>
      <Show when={yearlyCost() > 0}><p class="yearly-cost">Gastado en los últimos 12 meses: <b>{formatMoney(yearlyCost())}</b></p></Show>
      <Show when={props.definition.type === "measurements"}>
        <For each={measurementCharts}>
          {(chart) => {
            const points = createMemo(() => buildPoints(records(), chart.name));
            return <Show when={points().length > 1}><LineChart title={chart.title} unit={chart.unit} points={points()} /></Show>;
          }}
        </For>
      </Show>
      <Show when={records().length > 0} fallback={<p class="empty">{props.definition.emptyText}</p>}>
        <For each={groups()}>
          {(group) => (
            <section>
              <Show when={group.name}><h2>{group.name}</h2></Show>
              <For each={group.records}>{(record) => <RecordCard definition={props.definition} record={record} />}</For>
            </section>
          )}
        </For>
      </Show>
    </main>
  );
}
