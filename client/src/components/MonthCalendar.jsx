import { createMemo, createSignal, For } from "solid-js";
import { addDays, addMonths, countDaysBetween, formatLongDate, formatMonth, getDatePart, getToday } from "../../../shared/dates.js";
import { Icon } from "./Icon.jsx";

const WEEK_DAYS = ["lu", "ma", "mi", "ju", "vi", "sá", "do"];
const getMondayOffset = (dateText) => (new Date(`${dateText}T00:00Z`).getUTCDay() + 6) % 7;

// props: events, selectedDate, onSelect
export function MonthCalendar(props) {
  const [firstDay, setFirstDay] = createSignal(`${getToday().slice(0, 7)}-01`);
  const countByDate = createMemo(() => {
    const counts = new Map();
    for (const event of props.events) counts.set(getDatePart(event.startsAt), (counts.get(getDatePart(event.startsAt)) ?? 0) + 1);
    return counts;
  });
  const days = createMemo(() => Array.from({ length: countDaysBetween(firstDay(), addMonths(firstDay(), 1)) }, (_item, index) => addDays(firstDay(), index)));
  const changeMonth = (months) => setFirstDay(addMonths(firstDay(), months));
  const describeDay = (dateText) => `${formatLongDate(dateText)}${countByDate().has(dateText) ? `, ${countByDate().get(dateText)} en la agenda` : ""}`;

  return (
    <div class="month">
      <div class="month-header">
        <button type="button" class="icon-button" aria-label="Mes anterior" onClick={() => changeMonth(-1)}><Icon name="back" /></button>
        <b aria-live="polite">{formatMonth(firstDay())}</b>
        <button type="button" class="icon-button" aria-label="Mes siguiente" onClick={() => changeMonth(1)}><Icon name="forward" /></button>
      </div>
      <div class="month-days">
        <For each={WEEK_DAYS}>{(dayName) => <span class="month-day-name" aria-hidden="true">{dayName}</span>}</For>
        <For each={days()}>
          {(dateText, index) => (
            <button type="button" class="month-day" style={index() === 0 ? { "grid-column-start": getMondayOffset(dateText) + 1 } : undefined}
              classList={{ "has-events": countByDate().has(dateText), "is-today": dateText === getToday() }}
              aria-pressed={props.selectedDate === dateText} aria-label={describeDay(dateText)}
              onClick={() => props.onSelect(props.selectedDate === dateText ? null : dateText)}>
              {Number(dateText.slice(8))}
            </button>
          )}
        </For>
      </div>
    </div>
  );
}
