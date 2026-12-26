import { Show } from "solid-js";
import { formatLongDate, describeRelativeDay, getTimePart, getToday } from "../../../shared/dates.js";
import { Icon } from "../components/Icon.jsx";
import { SheetHeader } from "../components/SheetHeader.jsx";
import { downloadCalendar, getGoogleCalendarLink } from "../lib/calendar.js";
import { agenda, findRecord, saveRecord } from "../state/petStore.js";
import { closeSheet, openSheet } from "../state/sheets.js";
import { showError, showToast } from "../state/toast.js";

export function EventSheet(props) {
  const event = () => agenda().find((item) => item.id === props.eventId);
  const record = () => findRecord(event().recordType, event().recordId);
  const editRecord = (initialValues) => openSheet({ kind: "record", recordType: event().recordType, petId: event().petId, recordId: event().recordId, initialValues });
  const addNewDose = (fieldNames) => openSheet({
    kind: "record", recordType: event().recordType, petId: event().petId,
    initialValues: { date: getToday(), ...Object.fromEntries(fieldNames.map((name) => [name, record()[name]])) },
  });

  const completions = {
    appointments: { label: "Ya fue a la cita", run: async () => {
      await saveRecord("appointments", { ...record(), completed: true });
      showToast("Cita lista");
      await closeSheet();
    } },
    exams: { label: "Ya se lo hizo", run: () => editRecord({ ...record(), performedDate: getToday() }) },
    vaccines: { label: "Ya se la pusieron", run: () => addNewDose(["vaccineName", "clinic"]) },
    dewormings: { label: "Ya se lo di", run: () => addNewDose(["kind", "product"]) },
  };

  return (
    <Show when={event()} fallback={<SheetHeader title="Esto ya no está en la agenda" />}>
      <SheetHeader title={event().title} />
      <div class="event-details">
        <p class="event-when">{formatLongDate(event().startsAt)}<Show when={getTimePart(event().startsAt)}>, {getTimePart(event().startsAt)}</Show></p>
        <p>{event().petName}, {describeRelativeDay(event().startsAt).toLowerCase()}</p>
        <Show when={event().place}><p>{event().place}</p></Show>
        <Show when={event().details}><p>{event().details}</p></Show>
      </div>
      <button type="button" class="button button-main button-wide" onClick={() => completions[event().recordType].run()?.catch?.(showError)}><Icon name="check" size={20} />{completions[event().recordType].label}</button>
      <button type="button" class="button button-quiet button-wide" onClick={() => editRecord()}><Icon name="edit" size={20} />Cambiar la fecha o los datos</button>
      <h3>Pasar a mi teléfono</h3>
      <a class="button button-quiet button-wide" href={getGoogleCalendarLink(event())} target="_blank" rel="noopener"><Icon name="calendar" size={20} />Agregar a Google Calendar</a>
      <button type="button" class="button button-quiet button-wide" onClick={() => downloadCalendar([event()], "cita-agendadog.ics").catch(showError)}><Icon name="smartphone" size={20} />Agregar al iPhone u otro</button>
    </Show>
  );
}
