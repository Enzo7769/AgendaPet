// Una frase corta por sección, para saber cómo está todo sin tener que entrar.
import { buildAgenda, isExamDone, isMedicationActive, isOverdue } from "../../../shared/agenda.js";
import { describeRelativeDay } from "../../../shared/dates.js";
import { getRecordTitle } from "./format.js";

const countText = (amount, singular, plural) => `${amount} ${amount === 1 ? singular : plural}`;

function summarizeNextDose(pet, recordType, records) {
  const [nextEvent] = buildAgenda([pet], { [recordType]: records });
  if (!nextEvent) return { text: "Sin próxima fecha" };
  if (isOverdue(nextEvent)) return { text: `Atrasado: ${nextEvent.title.replace(/^(Vacuna|Antiparasitario:) /, "")}`, tone: "alert" };
  return { text: `Próxima fecha: ${describeRelativeDay(nextEvent.startsAt).toLowerCase()}` };
}

const summaryBuilders = {
  visits: (records) => ({ text: `Última: ${describeRelativeDay(records[0].date).toLowerCase()}` }),
  exams: (records) => {
    const pendingCount = records.filter((record) => !isExamDone(record)).length;
    return pendingCount ? { text: countText(pendingCount, "pendiente", "pendientes"), tone: "warn" } : { text: countText(records.length, "examen guardado", "exámenes guardados") };
  },
  appointments: (records) => ({ text: countText(records.filter((record) => !record.completed).length, "cita agendada", "citas agendadas") }),
  vaccines: (records, pet) => summarizeNextDose(pet, "vaccines", records),
  dewormings: (records, pet) => summarizeNextDose(pet, "dewormings", records),
  medications: (records) => {
    const activeCount = records.filter((record) => isMedicationActive(record)).length;
    return { text: activeCount ? `Tomando ${activeCount} ahora` : "No toma ninguno ahora" };
  },
  measurements: (records, _pet, definition) => ({ text: `${getRecordTitle(definition, records[0])}, ${describeRelativeDay(records[0].date).toLowerCase()}` }),
  foods: (records) => ({ text: (records.find((record) => !record.endDate) ?? records[0]).product }),
  observations: (records) => ({ text: `${records[0].title}, ${describeRelativeDay(records[0].date).toLowerCase()}` }),
};

export const summarizeSection = (definition, records, pet) => (records.length ? summaryBuilders[definition.type](records, pet, definition) : { text: "Sin anotar" });
