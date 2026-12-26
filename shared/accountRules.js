// Reglas de la cuenta. Las usan el servidor propio y la versión de Firebase.
import { validate } from "./validation.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const MINIMUM_PASSWORD_LENGTH = 8;
export const MAXIMUM_PASSWORD_LENGTH = 200;
export const REPEATED_EMAIL_MESSAGE = "Ya hay una cuenta con este correo. Prueba iniciando sesión.";
export const WRONG_LOGIN_MESSAGE = "El correo o la contraseña no coinciden.";
export const WRONG_PASSWORD_MESSAGE = "Esa no es tu contraseña actual.";

const accountDefinition = {
  fields: [
    { name: "name", type: "text", required: true, maximumLength: 60 },
    { name: "email", type: "text", required: true, maximumLength: 160 },
  ],
};

export const normalizeEmail = (email) => (typeof email === "string" ? email.trim().toLowerCase() : "");

export function findPasswordError(password) {
  if (typeof password !== "string" || password.length < MINIMUM_PASSWORD_LENGTH) return `Usa al menos ${MINIMUM_PASSWORD_LENGTH} caracteres.`;
  if (password.length > MAXIMUM_PASSWORD_LENGTH) return "La contraseña es demasiado larga.";
  return null;
}

export function findEmailError(email) {
  return EMAIL_PATTERN.test(normalizeEmail(email)) ? null : "Escribe un correo válido, como ana@correo.cl.";
}

export function validateAccount({ name, email, password } = {}) {
  const { values, errors } = validate(accountDefinition, { name, email: normalizeEmail(email) }, "");
  if (!errors.email && findEmailError(email)) errors.email = findEmailError(email);
  const passwordError = findPasswordError(password);
  if (passwordError) errors.password = passwordError;
  return { values, errors, isValid: Object.keys(errors).length === 0 };
}
