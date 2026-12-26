import { Show } from "solid-js";
import { isOverdue } from "../../../shared/agenda.js";
import { describeRelativeDay, getDatePart, getTimePart } from "../../../shared/dates.js";
import { openSheet } from "../state/sheets.js";
import { Icon } from "./Icon.jsx";

const monthFormatter = new Intl.DateTimeFormat("es-CL", { month: "short", timeZone: "UTC" });
const getMonthName = (dateText) => monthFormatter.format(new Date(`${getDatePart(dateText)}T00:00Z`)).replace(".", "");

export function EventRow(props) {
  const time = () => getTimePart(props.event.startsAt);
  return (
    <li>
      <button type="button" class="event-row" classList={{ "is-overdue": isOverdue(props.event) }} onClick={() => openSheet({ kind: "event", eventId: props.event.id })}>
        <span class="event-date"><b>{Number(getDatePart(props.event.startsAt).slice(8))}</b>{getMonthName(props.event.startsAt)}</span>
        <span class="event-text">
          <b>{props.event.title}</b>
          <span>
            <Show when={!props.hidePet}>{props.event.petName}, </Show>
            {describeRelativeDay(props.event.startsAt).toLowerCase()}<Show when={time()}> a las {time()}</Show>
          </span>
        </span>
        <Icon name="forward" size={20} />
      </button>
    </li>
  );
}
