import { createMemo, createSignal, For, Show } from "solid-js";
import { isOverdue } from "../../../shared/agenda.js";
import { addDays, formatLongDate, formatMonth, getDatePart, getToday } from "../../../shared/dates.js";
import { EventRow } from "../components/EventRow.jsx";
import { Icon } from "../components/Icon.jsx";
import { MonthCalendar } from "../components/MonthCalendar.jsx";
import { PhoneSync } from "../components/PhoneSync.jsx";
import { groupItems } from "../lib/groups.js";
import { agenda, data } from "../state/petStore.js";
import { openSheet } from "../state/sheets.js";

function getGroupName(event, today) {
  const date = getDatePart(event.startsAt);
  if (isOverdue(event, today)) return "Se pasó la fecha";
  if (date === today) return "Hoy";
  if (date <= addDays(today, 7)) return "Próximos 7 días";
  return formatMonth(date);
}

export function AgendaPage() {
  const [selectedDate, setSelectedDate] = createSignal(null);
  const groups = createMemo(() => {
    const today = getToday();
    const visibleEvents = selectedDate() ? agenda().filter((event) => getDatePart(event.startsAt) === selectedDate()) : agenda();
    return groupItems(visibleEvents, (event) => (selectedDate() ? formatLongDate(selectedDate()) : getGroupName(event, today)));
  });
  const addAppointment = () => openSheet({
    kind: "record", recordType: "appointments", petId: data.pets[0].id,
    initialValues: selectedDate() ? { scheduledAt: `${selectedDate()}T10:00` } : undefined,
  });

  return (
    <main class="page page-top agenda">
      <div class="agenda-calendar">
        <h1>Agenda</h1>
        <MonthCalendar events={agenda()} selectedDate={selectedDate()} onSelect={setSelectedDate} />
        <Show when={data.pets.length === 1}><button type="button" class="button button-main button-wide" onClick={addAppointment}><Icon name="plus" size={20} />Agendar cita</button></Show>
        <Show when={data.pets.length > 1}><button type="button" class="button button-main button-wide" onClick={() => openSheet({ kind: "add", petId: null })}><Icon name="plus" size={20} />Agendar o anotar</button></Show>
      </div>
      <div class="agenda-list">
        <Show when={selectedDate()}><button type="button" class="button button-text" onClick={() => setSelectedDate(null)}><Icon name="close" size={18} />Ver todas las fechas</button></Show>
        <For each={groups()} fallback={<p class="empty">{selectedDate() ? `Nada para el ${formatLongDate(selectedDate())}.` : "Aquí aparecerán las citas, los exámenes y las próximas vacunas."}</p>}>
          {(group) => (
            <section>
              <h2>{group.name}</h2>
              <ul class="event-list"><For each={group.items}>{(event) => <EventRow event={event} />}</For></ul>
            </section>
          )}
        </For>
      </div>
      <PhoneSync />
    </main>
  );
}
