import { For, Show } from "solid-js";
import { describeExamStatus, isMedicationActive } from "../../../shared/agenda.js";
import { formatDateWithTime, getNow } from "../../../shared/dates.js";
import { formatFieldValue, getRecordTitle } from "../lib/format.js";
import { openSheet } from "../state/sheets.js";
import { Attachments } from "./Attachments.jsx";
import { Icon } from "./Icon.jsx";
import { StatusChip } from "./StatusChip.jsx";

const isEmpty = (value) => value === null || value === undefined || value === "" || value === false;

const statusReaders = {
  exams: (record) => describeExamStatus(record, getNow()),
  medications: (record) => (isMedicationActive(record) ? { label: "Tomándolo", tone: "info" } : null),
  foods: (record) => (record.endDate ? null : { label: "La come ahora", tone: "info" }),
  appointments: (record) => (record.completed ? { label: "Ya fue", tone: "good" } : null),
};

export const getRecordStatus = (definition, record) => statusReaders[definition.type]?.(record) ?? null;

export function RecordCard(props) {
  const status = () => getRecordStatus(props.definition, props.record);
  const hiddenNames = () => new Set([props.definition.dateField, props.definition.titleField, "attachments", "completed", "resultLevel",
    ...(props.definition.type === "exams" ? ["detail"] : []), ...(props.definition.type === "measurements" ? ["heightCm"] : [])]);
  const visibleFields = () => props.definition.fields.filter((field) => !hiddenNames().has(field.name) && !isEmpty(props.record[field.name]));

  return (
    <article class="record">
      <header>
        <div>
          <p class="record-date">{formatDateWithTime(props.record[props.definition.dateField])}</p>
          <h3>{getRecordTitle(props.definition, props.record)}</h3>
        </div>
        <button type="button" class="icon-button" aria-label={`Editar ${getRecordTitle(props.definition, props.record)}`}
          onClick={() => openSheet({ kind: "record", recordType: props.definition.type, petId: props.record.petId, recordId: props.record.id })}>
          <Icon name="edit" size={20} />
        </button>
      </header>
      <Show when={status()}><StatusChip tone={status().tone}>{status().label}</StatusChip></Show>
      <Show when={visibleFields().length > 0}>
        <dl>
          <For each={visibleFields()}>
            {(field) => <div><dt>{field.shortLabel ?? field.label}</dt><dd>{formatFieldValue(field, props.record[field.name])}</dd></div>}
          </For>
        </dl>
      </Show>
      <Attachments files={props.record.attachments} />
    </article>
  );
}
