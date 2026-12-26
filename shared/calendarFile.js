// Genera calendarios en el formato estándar iCalendar (.ics, RFC 5545), el que
// entienden iPhone, Google Calendar, Samsung y Outlook.
import { addDays, convertLocalToUtc } from "./dates.js";
import { joinText } from "./agenda.js";

const EVENT_DURATION_MINUTES = 60;
const MAXIMUM_LINE_BYTES = 74;
const textEncoder = new TextEncoder();

const escapeText = (text) => String(text).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const toCalendarDate = (dateText) => dateText.replaceAll("-", "");
const toCalendarInstant = (date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

// El estándar pide cortar las líneas largas; se cuentan bytes para no partir una "ñ".
function foldLine(line) {
  const pieces = [];
  let currentPiece = "";
  let currentBytes = 0;
  for (const character of line) {
    const characterBytes = textEncoder.encode(character).length;
    if (currentBytes + characterBytes > MAXIMUM_LINE_BYTES) {
      pieces.push(currentPiece);
      currentPiece = "";
      currentBytes = 1;
    }
    currentPiece += character;
    currentBytes += characterBytes;
  }
  pieces.push(currentPiece);
  return pieces.join("\r\n ");
}

export const getEventTitle = (event) => `${event.petName}: ${event.title}`;

function getEventPeriod(event, timeZone) {
  if (event.isAllDay) return { start: toCalendarDate(event.startsAt), end: toCalendarDate(addDays(event.startsAt, 1)) };
  const start = convertLocalToUtc(event.startsAt, timeZone);
  return { start: toCalendarInstant(start), end: toCalendarInstant(new Date(start.getTime() + EVENT_DURATION_MINUTES * 60_000)) };
}

const buildAlarm = (trigger, title) => [
  "BEGIN:VALARM", "ACTION:DISPLAY", `TRIGGER:${trigger}`, `DESCRIPTION:${escapeText(title)}`, "END:VALARM",
];

function buildEventLines(event, { timeZone, createdAt }) {
  const { start, end } = getEventPeriod(event, timeZone);
  const valueType = event.isAllDay ? ";VALUE=DATE" : "";
  const title = getEventTitle(event);
  // Día completo: avisa a las 9:00 del día anterior. Con hora: un día y dos horas antes.
  const triggers = event.isAllDay ? ["-PT15H"] : ["-P1D", "-PT2H"];
  return [
    "BEGIN:VEVENT",
    `UID:${event.id}@agendadog`,
    `DTSTAMP:${toCalendarInstant(createdAt)}`,
    `DTSTART${valueType}:${start}`,
    `DTEND${valueType}:${end}`,
    `SUMMARY:${escapeText(title)}`,
    ...(event.place ? [`LOCATION:${escapeText(event.place)}`] : []),
    ...(event.details ? [`DESCRIPTION:${escapeText(event.details)}`] : []),
    ...triggers.flatMap((trigger) => buildAlarm(trigger, title)),
    "END:VEVENT",
  ];
}

export function buildCalendarFile(events, { timeZone, createdAt = new Date() }) {
  const lines = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//AgendaDog//Historial de mascotas//ES",
    "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:AgendaDog", `X-WR-TIMEZONE:${timeZone}`,
    "REFRESH-INTERVAL;VALUE=DURATION:PT1H", "X-PUBLISHED-TTL:PT1H",
    ...events.flatMap((event) => buildEventLines(event, { timeZone, createdAt })),
    "END:VCALENDAR",
  ];
  return `${lines.map(foldLine).join("\r\n")}\r\n`;
}

export function buildGoogleCalendarLink(event, timeZone) {
  const { start, end } = getEventPeriod(event, timeZone);
  const parameters = new URLSearchParams({
    action: "TEMPLATE", text: getEventTitle(event), dates: `${start}/${end}`,
    details: joinText([event.details, "Agendado con AgendaDog"], "\n"), location: event.place ?? "",
  });
  return `https://calendar.google.com/calendar/render?${parameters}`;
}
