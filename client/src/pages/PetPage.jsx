import { For, Show } from "solid-js";
import { describeExamStatus, isExamDone, isMedicationActive } from "../../../shared/agenda.js";
import { describeAge, describeRelativeDay, formatShortDate, getNow, getToday } from "../../../shared/dates.js";
import { getRecordDefinition, recordDefinitions } from "../../../shared/definitions.js";
import { Attachments } from "../components/Attachments.jsx";
import { EventRow } from "../components/EventRow.jsx";
import { Icon } from "../components/Icon.jsx";
import { PetPortrait } from "../components/PetPortrait.jsx";
import { StatusChip } from "../components/StatusChip.jsx";
import { formatNumber, getRecordTitle } from "../lib/format.js";
import { summarizeSection } from "../lib/sectionSummaries.js";
import { agenda, listRecords } from "../state/petStore.js";
import { getPetLink } from "../state/router.js";
import { openSheet } from "../state/sheets.js";

const RECENT_EXAMS_LIMIT = 3;
const examDefinition = getRecordDefinition("exams");

function LastVisit(props) {
  const visit = () => listRecords(props.pet.id, getRecordDefinition("visits"))[0];
  const addVisit = () => openSheet({ kind: "record", recordType: "visits", petId: props.pet.id });
  return (
    <section>
      <h2>Última vez en el veterinario</h2>
      <Show when={visit()} fallback={<div class="empty"><p>Todavía no hay visitas anotadas.</p><button type="button" class="button button-quiet" onClick={addVisit}><Icon name="plus" size={20} />Anotar visita</button></div>}>
        <p class="last-visit-date">{formatShortDate(visit().date)} <span>{describeRelativeDay(visit().date).toLowerCase()}, por {visit().reason.toLowerCase()}</span></p>
        <dl class="facts">
          <Show when={visit().diagnosis}><div><dt>Le dijeron</dt><dd>{visit().diagnosis}</dd></div></Show>
          <Show when={visit().treatment}><div><dt>Le indicaron</dt><dd>{visit().treatment}</dd></div></Show>
        </dl>
        <Attachments files={visit().attachments} />
      </Show>
    </section>
  );
}

function RecentExams(props) {
  const exams = () => {
    const records = listRecords(props.pet.id, examDefinition);
    return [...records.filter((exam) => !isExamDone(exam)), ...records.filter(isExamDone)].slice(0, RECENT_EXAMS_LIMIT);
  };
  return (
    <Show when={exams().length > 0}>
      <section>
        <h2>Exámenes</h2>
        <ul class="exam-list">
          <For each={exams()}>
            {(exam) => {
              const status = () => describeExamStatus(exam, getNow());
              return (
                <li>
                  <button type="button" onClick={() => openSheet({ kind: "record", recordType: "exams", petId: props.pet.id, recordId: exam.id })}>
                    <span class="exam-title"><b>{getRecordTitle(examDefinition, exam)}</b><StatusChip tone={status().tone}>{status().label}</StatusChip></span>
                    <Show when={exam.result} fallback={<span>{exam.scheduledAt && !isExamDone(exam) ? describeRelativeDay(exam.scheduledAt) : `Pedido el ${formatShortDate(exam.requestedDate)}`}</span>}><span>{exam.result}</span></Show>
                  </button>
                </li>
              );
            }}
          </For>
        </ul>
        <a href={getPetLink(props.pet.id, "examenes")} class="text-link">Ver todos los exámenes</a>
      </section>
    </Show>
  );
}

function CurrentMedications(props) {
  const medications = () => listRecords(props.pet.id, getRecordDefinition("medications")).filter((record) => isMedicationActive(record));
  return (
    <Show when={medications().length > 0}>
      <section>
        <h2>Está tomando</h2>
        <ul class="medication-list">
          <For each={medications()}>
            {(medication) => <li><b>{medication.medicationName}</b><span>{medication.dose}, {medication.frequency.toLowerCase()}<Show when={medication.endDate}> hasta el {formatShortDate(medication.endDate)}</Show></span></li>}
          </For>
        </ul>
      </section>
    </Show>
  );
}

function SectionLink(props) {
  return (
    <li>
      <a href={getPetLink(props.petId, props.slug)}>
        <Icon name={props.icon} /><span class="section-link-text"><b>{props.title}</b><span class={props.tone ? `tone-${props.tone}` : undefined}>{props.text}</span></span><Icon name="forward" size={20} />
      </a>
    </li>
  );
}

export function PetPage(props) {
  const events = () => agenda().filter((event) => event.petId === props.pet.id);
  const latestWeight = () => listRecords(props.pet.id, getRecordDefinition("measurements")).find((record) => record.weightKg);
  const latestHeight = () => listRecords(props.pet.id, getRecordDefinition("measurements")).find((record) => record.heightCm);

  return (
    <main class={`collar-${props.pet.collarColor ?? "azul"}`}>
      <header class="pet-header">
        <PetPortrait pet={props.pet} size="large" />
        <div class="pet-header-text">
          <h1>{props.pet.name}</h1>
          <p>{[props.pet.breed, props.pet.sex].filter(Boolean).join(", ")}</p>
        </div>
        <button type="button" class="button pet-edit" onClick={() => openSheet({ kind: "pet", petId: props.pet.id })}><Icon name="edit" size={18} />Editar</button>
        <dl class="pet-numbers">
          <div><dt>Edad</dt><dd>{describeAge(props.pet.birthDate, getToday()) || "Sin anotar"}</dd></div>
          <div><dt>Peso</dt><dd>{latestWeight() ? `${formatNumber(latestWeight().weightKg)} kg` : "Sin anotar"}</dd></div>
          <div><dt>Estatura</dt><dd>{latestHeight() ? `${formatNumber(latestHeight().heightCm)} cm` : "Sin anotar"}</dd></div>
        </dl>
      </header>
      <Show when={props.pet.allergies || props.pet.conditions}>
        <div class="health-alert">
          <Icon name="alert" />
          <div>
            <Show when={props.pet.allergies}><p><b>Alergia:</b> {props.pet.allergies}</p></Show>
            <Show when={props.pet.conditions}><p><b>Condición:</b> {props.pet.conditions}</p></Show>
          </div>
        </div>
      </Show>

      <div class="page pet-columns">
        <div>
          <section>
            <h2>Próximas fechas</h2>
            <Show when={events().length > 0} fallback={<p class="empty">No tiene nada agendado.</p>}>
              <ul class="event-list"><For each={events().slice(0, 3)}>{(event) => <EventRow event={event} hidePet />}</For></ul>
            </Show>
            <button type="button" class="button button-quiet" onClick={() => openSheet({ kind: "record", recordType: "appointments", petId: props.pet.id })}><Icon name="plus" size={20} />Agendar cita</button>
          </section>
          <LastVisit pet={props.pet} />
          <RecentExams pet={props.pet} />
          <CurrentMedications pet={props.pet} />
        </div>
        <section>
          <h2>Todo sobre {props.pet.name}</h2>
          <ul class="section-links">
            <SectionLink petId={props.pet.id} slug="historial" icon="history" title="Historial completo" text="Todo, ordenado por fecha" />
            <SectionLink petId={props.pet.id} slug="resumen" icon="file" title="Resumen para el veterinario" text="Para mostrar o enviar" />
            <For each={recordDefinitions}>
              {(definition) => {
                const summary = () => summarizeSection(definition, listRecords(props.pet.id, definition), props.pet);
                return <SectionLink petId={props.pet.id} slug={definition.slug} icon={definition.icon} title={definition.title} text={summary().text} tone={summary().tone} />;
              }}
            </For>
          </ul>
        </section>
      </div>
    </main>
  );
}
