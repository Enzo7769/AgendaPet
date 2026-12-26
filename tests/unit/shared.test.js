import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";
import { buildAgenda, describeExamStatus } from "../../shared/agenda.js";
import { buildCalendarFile, buildGoogleCalendarLink } from "../../shared/calendarFile.js";
import { addMonths, convertLocalToUtc, describeAge, describeRelativeDay, isValidDate, isValidDateTime } from "../../shared/dates.js";
import { petDefinition, recordDefinitions } from "../../shared/definitions.js";
import { createExampleData } from "../../shared/exampleData.js";
import { validate } from "../../shared/validation.js";

const pets = [{ id: "dog-1", name: "Toby" }];

test("fechas: meses cortos, bisiestos y textos", () => {
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2028-02-29", 12), "2029-02-28");
  assert.equal(addMonths("2026-12-15", 1), "2027-01-15");
  assert.equal(isValidDate("2027-02-29"), false);
  assert.equal(isValidDateTime("2026-12-25T24:00"), false);
  assert.equal(describeAge("2020-06-15", "2026-06-14"), "5 años y 11 meses");
  assert.equal(describeAge("2026-12-20", "2026-12-25"), "5 días");
  assert.equal(describeRelativeDay("2026-12-26", "2026-12-25"), "Mañana");
  assert.equal(describeRelativeDay("2025-12-25", "2026-12-25"), "Hace 1 año");
});

test("zona horaria: Santiago cambia de hora entre verano e invierno", () => {
  assert.equal(convertLocalToUtc("2026-12-25T10:30", "America/Santiago").toISOString(), "2026-12-25T13:30:00.000Z");
  assert.equal(convertLocalToUtc("2026-07-25T10:30", "America/Santiago").toISOString(), "2026-07-25T14:30:00.000Z");
});

test("la agenda ignora lo hecho y las dosis que ya se renovaron", () => {
  const agenda = buildAgenda(pets, {
    appointments: [
      { id: "a1", petId: "dog-1", appointmentType: "Control", scheduledAt: "2027-01-10T09:00", completed: false },
      { id: "a2", petId: "dog-1", appointmentType: "Control", scheduledAt: "2027-01-01T09:00", completed: true },
    ],
    exams: [
      { id: "e1", petId: "dog-1", examType: "Radiografía", scheduledAt: "2027-01-05T09:00" },
      { id: "e2", petId: "dog-1", examType: "Ecografía", scheduledAt: "2027-01-06T09:00", performedDate: "2027-01-06" },
    ],
    vaccines: [
      { id: "v1", petId: "dog-1", vaccineName: "Antirrábica", date: "2025-01-01", nextDate: "2026-01-01" },
      { id: "v2", petId: "dog-1", vaccineName: "antirrabica ", date: "2026-01-03", nextDate: "2027-01-03" },
    ],
  });
  assert.deepEqual(agenda.map((event) => event.recordId), ["v2", "e1", "a1"]);
});

test("estado de los exámenes", () => {
  const now = "2026-12-25T12:00";
  assert.equal(describeExamStatus({}, now).label, "Falta pedir hora");
  assert.equal(describeExamStatus({ scheduledAt: "2026-12-26T09:00" }, now).label, "Con hora");
  assert.equal(describeExamStatus({ scheduledAt: "2026-12-24T09:00" }, now).label, "¿Ya se lo hizo?");
  assert.equal(describeExamStatus({ performedDate: "2026-12-24" }, now).label, "Esperando resultado");
  assert.equal(describeExamStatus({ result: "ok", resultLevel: "Alterado" }, now).tone, "alert");
});

test("el archivo de calendario cumple el formato", () => {
  const [event] = buildAgenda(pets, { appointments: [{ id: "a1", petId: "dog-1", appointmentType: "Control", scheduledAt: "2027-01-10T09:00", notes: `Llevar; todo, ñandú 🐶 ${"larguísimo ".repeat(12)}\nsegunda línea` }] });
  const text = buildCalendarFile([event], { timeZone: "America/Santiago", createdAt: new Date("2026-12-25T00:00:00Z") });
  for (const line of text.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
  const unfoldedText = text.replace(/\r\n /g, "");
  assert.match(unfoldedText, /Llevar\\; todo\\, ñandú 🐶/);
  assert.match(unfoldedText, /\\nsegunda línea/);
  assert.match(text, /DTSTART:20270110T120000Z\r\nDTEND:20270110T130000Z/);
  assert.match(buildGoogleCalendarLink(event, "America/Santiago"), /dates=20270110T120000Z%2F20270110T130000Z/);
});

test("los datos de ejemplo siempre son válidos", () => {
  const today = "2026-12-25";
  const example = createExampleData(today);
  assert.deepEqual(validate(petDefinition, example.pet, today).errors, {});
  for (const definition of recordDefinitions) {
    assert.ok(example.records[definition.type].length > 0, definition.type);
    for (const record of example.records[definition.type]) assert.deepEqual(validate(definition, record, today).errors, {}, definition.type);
  }
});

test("las reglas de Firebase permiten exactamente los tipos de registro que existen", async () => {
  const rules = await readFile(new URL("../../firebase/firestore.rules", import.meta.url), "utf8");
  const allowedNames = /collectionName in \[([^\]]+)\]/.exec(rules)[1].match(/\w+/g);
  assert.deepEqual(allowedNames.sort(), ["pets", "files", ...recordDefinitions.map((definition) => definition.type)].sort());
});
