// Junta en una sola lista todo lo que tiene fecha pendiente: citas, exámenes,
// próximas vacunas y próximos antiparasitarios.
import { getDatePart, getToday } from "./dates.js";

export const joinText = (parts, separator = ". ") => parts.filter(Boolean).join(separator);
const normalizeText = (text) => text.trim().toLocaleLowerCase("es").normalize("NFD").replace(/\p{Diacritic}/gu, "");

// Si ya se puso una dosis más nueva de lo mismo, la fecha antigua deja de estar pendiente.
function keepLatestDose(records, getGroup) {
  const latestByGroup = new Map();
  for (const record of records) {
    const groupKey = `${record.petId}|${normalizeText(getGroup(record))}`;
    const current = latestByGroup.get(groupKey);
    if (!current || record.date > current.date) latestByGroup.set(groupKey, record);
  }
  return [...latestByGroup.values()].filter((record) => record.nextDate);
}

export const isExamDone = (exam) => Boolean(exam.performedDate || exam.result || exam.resultLevel);

export function describeExamStatus(exam, now) {
  if (exam.resultLevel) return { label: exam.resultLevel, tone: { Normal: "good", Alterado: "alert" }[exam.resultLevel] ?? "warn" };
  if (exam.result) return { label: "Con resultado", tone: "good" };
  if (exam.performedDate) return { label: "Esperando resultado", tone: "warn" };
  if (exam.scheduledAt) return exam.scheduledAt < now ? { label: "¿Ya se lo hizo?", tone: "alert" } : { label: "Con hora", tone: "info" };
  return { label: "Falta pedir hora", tone: "warn" };
}

const eventBuilders = {
  appointments: (records) => records.filter((record) => !record.completed).map((record) => ({
    record, startsAt: record.scheduledAt, title: record.appointmentType, place: record.place,
    details: joinText([record.phone && `Teléfono: ${record.phone}`, record.notes]),
  })),
  exams: (records) => records.filter((record) => record.scheduledAt && !isExamDone(record)).map((record) => ({
    record, startsAt: record.scheduledAt, title: record.examType, place: record.place,
    details: joinText([record.detail, record.preparation && `Preparación: ${record.preparation}`, record.notes]),
  })),
  vaccines: (records) => keepLatestDose(records, (record) => record.vaccineName).map((record) => ({
    record, startsAt: record.nextDate, title: `Vacuna ${record.vaccineName}`, place: record.clinic, details: "",
  })),
  dewormings: (records) => keepLatestDose(records, (record) => record.kind).map((record) => ({
    record, startsAt: record.nextDate, title: `Antiparasitario: ${record.product}`, place: null, details: record.kind,
  })),
};

export function buildAgenda(pets, records) {
  const petNames = new Map(pets.map((pet) => [pet.id, pet.name]));
  return Object.entries(eventBuilders)
    .flatMap(([recordType, buildEvents]) => buildEvents(records[recordType] ?? []).map(({ record, ...event }) => ({
      ...event,
      id: `${recordType}-${record.id}`,
      recordType,
      recordId: record.id,
      petId: record.petId,
      petName: petNames.get(record.petId) ?? "",
      isAllDay: event.startsAt.length === 10,
    })))
    .filter((event) => petNames.has(event.petId))
    .sort((first, second) => first.startsAt.localeCompare(second.startsAt));
}

export const isOverdue = (event, today = getToday()) => getDatePart(event.startsAt) < today;

export const isMedicationActive = (medication, today = getToday()) =>
  medication.startDate <= today && (!medication.endDate || medication.endDate >= today);
