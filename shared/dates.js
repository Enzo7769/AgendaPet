// Funciones de fecha compartidas. Las fechas se guardan como texto local:
//   "2026-12-25"        (solo día)
//   "2026-12-25T10:30"  (día y hora)
// Así "10:30" siempre significa las 10:30 donde vive el usuario.

const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const DATE_TIME_PATTERN = /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;
const MILLISECONDS_PER_DAY = 86_400_000;

const padNumber = (number) => String(number).padStart(2, "0");

export function isValidDate(text) {
  const match = DATE_PATTERN.exec(text);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const candidate = new Date(Date.UTC(year, month - 1, day));
  return year >= 1900 && candidate.getUTCMonth() === month - 1 && candidate.getUTCDate() === day;
}

export function isValidDateTime(text) {
  const match = DATE_TIME_PATTERN.exec(text);
  return Boolean(match) && isValidDate(match[1]);
}

export const getDatePart = (text) => (text ? text.slice(0, 10) : "");
export const getTimePart = (text) => (text && text.length > 10 ? text.slice(11, 16) : "");

export function formatLocalDate(date) {
  return `${date.getFullYear()}-${padNumber(date.getMonth() + 1)}-${padNumber(date.getDate())}`;
}

export function formatLocalDateTime(date) {
  return `${formatLocalDate(date)}T${padNumber(date.getHours())}:${padNumber(date.getMinutes())}`;
}

export const getToday = () => formatLocalDate(new Date());
export const getNow = () => formatLocalDateTime(new Date());

const toUtcDate = (dateText) => {
  const [year, month, day] = getDatePart(dateText).split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

const fromUtcDate = (date) => date.toISOString().slice(0, 10);

export function addDays(dateText, days) {
  return fromUtcDate(new Date(toUtcDate(dateText).getTime() + days * MILLISECONDS_PER_DAY));
}

// Sumar un mes al 31 de enero da 28/29 de febrero, no 3 de marzo.
export function addMonths(dateText, months) {
  const start = toUtcDate(dateText);
  const firstOfTarget = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + months, 1));
  const lastDayOfTarget = new Date(
    Date.UTC(firstOfTarget.getUTCFullYear(), firstOfTarget.getUTCMonth() + 1, 0),
  ).getUTCDate();
  firstOfTarget.setUTCDate(Math.min(start.getUTCDate(), lastDayOfTarget));
  return fromUtcDate(firstOfTarget);
}

export function countDaysBetween(startText, endText) {
  return Math.round((toUtcDate(endText) - toUtcDate(startText)) / MILLISECONDS_PER_DAY);
}

function createDateFormatter(options) {
  return new Intl.DateTimeFormat("es-CL", { timeZone: "UTC", ...options });
}

const shortFormatter = createDateFormatter({ day: "numeric", month: "short", year: "numeric" });
const longFormatter = createDateFormatter({ weekday: "long", day: "numeric", month: "long" });
const monthFormatter = createDateFormatter({ month: "long", year: "numeric" });

export const formatShortDate = (text) => (text ? shortFormatter.format(toUtcDate(text)).replace(/\./g, "").replaceAll("-", " ") : "");
export const formatLongDate = (text) => (text ? longFormatter.format(toUtcDate(text)) : "");
export const formatMonth = (text) => (text ? monthFormatter.format(toUtcDate(text)) : "");

export function formatDateWithTime(text) {
  const time = getTimePart(text);
  return time ? `${formatShortDate(text)}, ${time}` : formatShortDate(text);
}

const describeAmount = (amount, singular, plural) => `${amount} ${amount === 1 ? singular : plural}`;

export function describeRelativeDay(dateText, today = getToday()) {
  const days = countDaysBetween(today, dateText);
  if (days === 0) return "Hoy";
  if (days === 1) return "Mañana";
  if (days === -1) return "Ayer";
  const distance = Math.abs(days);
  let amount = describeAmount(distance, "día", "días");
  if (distance >= 60 && distance < 365) amount = describeAmount(Math.floor(distance / 30), "mes", "meses");
  if (distance >= 365) amount = describeAmount(Math.floor(distance / 365), "año", "años");
  return days > 0 ? `En ${amount}` : `Hace ${amount}`;
}

export function describeAge(birthDate, today = getToday()) {
  if (!birthDate || birthDate > today) return "";
  const [birthYear, birthMonth, birthDay] = birthDate.split("-").map(Number);
  const [year, month, day] = today.split("-").map(Number);
  let totalMonths = (year - birthYear) * 12 + (month - birthMonth);
  if (day < birthDay) totalMonths -= 1;
  if (totalMonths < 1) return describeAmount(countDaysBetween(birthDate, today), "día", "días");
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  if (years === 0) return describeAmount(months, "mes", "meses");
  if (months === 0) return describeAmount(years, "año", "años");
  return `${describeAmount(years, "año", "años")} y ${describeAmount(months, "mes", "meses")}`;
}

// Convierte una hora local de una zona (ej. America/Santiago) a un instante UTC,
// respetando el horario de verano de esa zona.
export function convertLocalToUtc(dateTimeText, timeZone) {
  const wantedTime = Date.parse(`${dateTimeText}:00Z`);
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone, hourCycle: "h23",
    year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
  });
  const getZoneOffset = (instant) => {
    const parts = Object.fromEntries(formatter.formatToParts(new Date(instant)).map((part) => [part.type, Number(part.value)]));
    return Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute, parts.second) - instant;
  };
  const firstGuess = wantedTime - getZoneOffset(wantedTime);
  return new Date(wantedTime - getZoneOffset(firstGuess));
}
