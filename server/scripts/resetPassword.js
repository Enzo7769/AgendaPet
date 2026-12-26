// Uso: npm run reset-password -- ana@correo.cl
import { randomBytes } from "node:crypto";
import { readEnvironment } from "../src/config/environment.js";
import { createContainer } from "../src/container.js";

const email = process.argv[2]?.trim().toLowerCase();
const { userRepository, authService, database } = createContainer(readEnvironment());
const user = email && userRepository.findByEmail(email);

if (!user) {
  console.error("No hay ninguna cuenta con ese correo. Uso: npm run reset-password -- correo@ejemplo.cl");
  process.exitCode = 1;
} else {
  const temporaryPassword = randomBytes(9).toString("base64url");
  await authService.setPassword(user, temporaryPassword);
  console.log(`Clave temporal para ${email}: ${temporaryPassword}\nCámbiala en "Cuenta" apenas entres.`);
}
database.close();
