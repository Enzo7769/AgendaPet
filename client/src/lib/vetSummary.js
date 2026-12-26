// Resumen corto, pensado para que un veterinario que no conoce al perro lo lea en un minuto.
import { buildAgenda, isMedicationActive } from "../../../shared/agenda.js";
import { describeAge, formatDateWithTime, formatShortDate } from "../../../shared/dates.js";
import { getRecordDefinition } from "../../../shared/definitions.js";
import { listRecords } from "../state/petStore.js";
import { formatFieldValue, getRecordTitle } from "./format.js";

const RECENT_LIMIT = 5;
const joinParts = (parts) => parts.filter(Boolean).join(". ").replace(/\.\. /g, ". ");

export function buildVetSummary(pet) {
  const list = (recordType) => listRecords(pet.id, getRecordDefinition(recordType));
  const describeMeasurement = (record) => `${formatShortDate(record.date)}: ${getRecordTitle(getRecordDefinition("measurements"), record)}`;
  const identityFields = [
    ["Edad", pet.birthDate && `${describeAge(pet.birthDate)} (nació el ${formatShortDate(pet.birthDate)})`], ["Raza", pet.breed], ["Sexo", pet.sex],
    ["Esterilizado", pet.sterilized], ["Pelaje", pet.coat], ["Microchip", pet.microchip], ["Grupo sanguíneo", pet.bloodType],
    ["Veterinario", joinParts([pet.vetName, pet.vetPhone])],
  ].filter(([, value]) => value).map(([label, value]) => `${label}: ${value}`);
  const events = buildAgenda([pet], { appointments: list("appointments"), exams: list("exams"), vaccines: list("vaccines"), dewormings: list("dewormings") });

  return [
    { title: "Datos", lines: identityFields },
    { title: "Alergias", lines: [pet.allergies ?? "Ninguna anotada"], isImportant: Boolean(pet.allergies) },
    { title: "Enfermedades o condiciones", lines: [pet.conditions ?? "Ninguna anotada"] },
    { title: "Remedios que toma ahora", lines: list("medications").filter((record) => isMedicationActive(record)).map((record) => joinParts([`${record.medicationName}: ${record.dose}, ${record.frequency.toLowerCase()}`, record.reason])) },
    { title: "Comida actual", lines: list("foods").filter((record) => !record.endDate).map((record) => joinParts([record.product, record.gramsPerDay && `${record.gramsPerDay} gramos al día`])) },
    { title: "Peso y estatura", lines: list("measurements").slice(0, RECENT_LIMIT).map(describeMeasurement) },
    { title: "Últimas visitas", lines: list("visits").slice(0, RECENT_LIMIT).map((record) => joinParts([`${formatShortDate(record.date)}: ${record.reason}`, record.diagnosis, record.treatment && `Indicado: ${record.treatment}`])) },
    { title: "Exámenes", lines: list("exams").slice(0, RECENT_LIMIT).map((record) => joinParts([`${formatShortDate(record.performedDate ?? record.requestedDate)}: ${getRecordTitle(getRecordDefinition("exams"), record)}`, record.resultLevel, record.result ?? (record.resultLevel ? null : "Sin resultado todavía")])) },
    { title: "Vacunas", lines: list("vaccines").map((record) => joinParts([`${formatShortDate(record.date)}: ${record.vaccineName}`, record.nextDate && `Próxima: ${formatShortDate(record.nextDate)}`])) },
    { title: "Antiparasitarios", lines: list("dewormings").slice(0, RECENT_LIMIT).map((record) => joinParts([`${formatShortDate(record.date)}: ${record.product}`, formatFieldValue({ type: "text" }, record.kind)])) },
    { title: "Síntomas recientes", lines: list("observations").slice(0, RECENT_LIMIT).map((record) => joinParts([`${formatShortDate(record.date)}: ${record.title}`, record.detail])) },
    { title: "Próximas fechas", lines: events.map((event) => `${formatDateWithTime(event.startsAt)}: ${event.title}`) },
  ].filter((block) => block.lines.length > 0);
}

export const convertSummaryToText = (pet, blocks) => [
  `Ficha de ${pet.name}`,
  ...blocks.map((block) => `${block.title}\n${block.lines.map((line) => `- ${line}`).join("\n")}`),
].join("\n\n");
