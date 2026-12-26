import { formatDateWithTime, formatShortDate } from "../../../shared/dates.js";

const moneyFormatter = new Intl.NumberFormat("es-CL", { style: "currency", currency: "CLP", maximumFractionDigits: 0 });
const numberFormatter = new Intl.NumberFormat("es-CL", { maximumFractionDigits: 2 });

export const formatMoney = (amount) => moneyFormatter.format(amount);
export const formatNumber = (number) => numberFormatter.format(number);

const formatters = {
  date: formatShortDate,
  datetime: formatDateWithTime,
  money: formatMoney,
  boolean: (value) => (value ? "Sí" : "No"),
};

export function formatFieldValue(field, value) {
  if (field.type === "number") return `${formatNumber(value)} ${field.unit}`;
  return (formatters[field.type] ?? String)(value);
}

export function getRecordTitle(definition, record) {
  if (definition.type === "measurements") {
    return [record.weightKg && `${formatNumber(record.weightKg)} kg`, record.heightCm && `${formatNumber(record.heightCm)} cm`].filter(Boolean).join(" y ");
  }
  if (definition.type === "exams" && record.detail) return `${record.examType}: ${record.detail}`;
  return record[definition.titleField];
}
