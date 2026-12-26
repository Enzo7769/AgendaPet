// Valida y limpia los datos de cualquier definición. La usa el formulario (para avisar
// al tiro) y también el servidor (porque nunca se confía en lo que manda el navegador).
import { collarColors } from "./definitions.js";
import { isValidDate, isValidDateTime } from "./dates.js";

const MAXIMUM_ATTACHMENTS = 6;
const DEFAULT_TEXT_LENGTH = 120;
const DEFAULT_TEXTAREA_LENGTH = 4000;
const FILE_ID_PATTERN = /^[A-Za-z0-9_-]{8,80}$/;

const accept = (value) => ({ value });
const reject = (error) => ({ error });

function readText(rawValue, field) {
  if (typeof rawValue !== "string") return reject("Escribe un texto.");
  const maximumLength = field.maximumLength ?? (field.type === "textarea" ? DEFAULT_TEXTAREA_LENGTH : DEFAULT_TEXT_LENGTH);
  const text = rawValue.trim();
  return text.length > maximumLength ? reject(`Usa máximo ${maximumLength} letras.`) : accept(text);
}

function readNumber(rawValue, field) {
  const number = typeof rawValue === "string" ? Number(rawValue.trim().replace(",", ".")) : rawValue;
  if (typeof number !== "number" || !Number.isFinite(number)) return reject("Escribe solo números.");
  if (number < field.minimum) return reject(`Debe ser ${field.minimum} o más.`);
  if (number > field.maximum) return reject(`Debe ser ${field.maximum} o menos.`);
  return accept(Number(number.toFixed(field.decimals ?? 0)));
}

function readOption(rawValue, field) {
  return field.options.includes(rawValue) ? accept(rawValue) : reject("Elige una de las opciones.");
}

function readDate(rawValue, field, context) {
  if (typeof rawValue !== "string" || !isValidDate(rawValue)) return reject("Esa fecha no existe.");
  if (field.notFuture && rawValue > context.latestToday) return reject("La fecha no puede ser después de hoy.");
  return accept(rawValue);
}

function readFiles(rawValue) {
  if (!Array.isArray(rawValue)) return reject("Los archivos no son válidos.");
  if (rawValue.length > MAXIMUM_ATTACHMENTS) return reject(`Máximo ${MAXIMUM_ATTACHMENTS} archivos.`);
  const areValid = rawValue.every((file) => file && FILE_ID_PATTERN.test(file.id) && typeof file.name === "string" && typeof file.contentType === "string");
  if (!areValid) return reject("Los archivos no son válidos.");
  return accept(rawValue.map((file) => ({ id: file.id, name: file.name.slice(0, 120), contentType: file.contentType.slice(0, 60) })));
}

const readers = {
  text: readText, textarea: readText, suggest: readText, phone: readText,
  number: readNumber, money: readNumber,
  select: readOption, choice: readOption,
  collar: (rawValue) => readOption(rawValue, { options: collarColors }),
  date: readDate,
  datetime: (rawValue) => (typeof rawValue === "string" && isValidDateTime(rawValue) ? accept(rawValue) : reject("Pon el día y la hora.")),
  boolean: (rawValue) => (typeof rawValue === "boolean" ? accept(rawValue) : reject("Marca sí o no.")),
  photo: (rawValue) => (typeof rawValue === "string" && FILE_ID_PATTERN.test(rawValue) ? accept(rawValue) : reject("La foto no es válida.")),
  files: readFiles,
};

export function getEmptyValue(field) {
  if (field.type === "files") return [];
  if (field.type === "boolean") return false;
  return null;
}

const isBlank = (value) => value === undefined || value === null || (typeof value === "string" && value.trim() === "");

// latestToday: último día aceptado como "hoy".
export function validate(definition, input, latestToday) {
  const source = input && typeof input === "object" ? input : {};
  const values = {};
  const errors = {};

  for (const field of definition.fields) {
    const rawValue = source[field.name];
    if (isBlank(rawValue)) {
      values[field.name] = getEmptyValue(field);
      if (field.required) errors[field.name] = "Falta completar esto.";
      continue;
    }
    const outcome = readers[field.type](rawValue, field, { latestToday });
    if (outcome.error) errors[field.name] = outcome.error;
    else values[field.name] = outcome.value;
  }

  for (const field of definition.fields) {
    const startDate = field.after && values[field.after];
    if (startDate && values[field.name] && values[field.name] < startDate) {
      errors[field.name] = "Debe ser después de la primera fecha.";
    }
  }

  const { requireOneOf } = definition;
  if (requireOneOf && requireOneOf.fields.every((name) => isBlank(values[name]) && !errors[name])) {
    errors[requireOneOf.fields[0]] = requireOneOf.message;
  }

  return { values, errors, isValid: Object.keys(errors).length === 0 };
}
