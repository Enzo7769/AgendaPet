import { buildCalendarFile, buildGoogleCalendarLink } from "../../../shared/calendarFile.js";
import { gateway } from "../state/gateway.js";

const getTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export const getGoogleCalendarLink = (event) => buildGoogleCalendarLink(event, getTimeZone());

export function downloadCalendar(events, filename) {
  const text = buildCalendarFile(events, { timeZone: getTimeZone() });
  return gateway.downloadFile(new Blob([text], { type: "text/calendar" }), filename);
}
