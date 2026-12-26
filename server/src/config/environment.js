import path from "node:path";
import { fileURLToPath } from "node:url";

const projectFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const MEGABYTE = 1024 * 1024;

export function readEnvironment(variables = process.env) {
  const dataFolder = path.resolve(projectFolder, variables.DATA_FOLDER ?? "data");
  return {
    port: Number(variables.PORT ?? 3000),
    // Dirección pública (https://...). Se usa para armar el enlace del calendario.
    publicUrl: variables.PUBLIC_URL?.replace(/\/+$/, "") ?? null,
    // Cuántos proxys (nginx, Caddy) hay delante. 0 = ninguno.
    trustedProxies: Number(variables.TRUSTED_PROXIES ?? 0),
    databasePath: variables.DATABASE_PATH ?? path.join(dataFolder, "agendadog.sqlite"),
    uploadsFolder: path.join(dataFolder, "uploads"),
    clientFolder: path.join(projectFolder, "dist"),
    sessionDays: 30,
    maximumFileBytes: 10 * MEGABYTE,
    maximumUserBytes: Number(variables.MAX_USER_STORAGE_MB ?? 500) * MEGABYTE,
    maximumLoginAttempts: Number(variables.MAX_LOGIN_ATTEMPTS ?? 10),
  };
}
