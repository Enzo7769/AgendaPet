import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const deriveKey = promisify(scrypt);
const KEY_LENGTH = 64;
const COST_OPTIONS = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };

// La contraseña nunca se guarda: solo un resumen imposible de revertir, con una sal distinta por usuario.
export class PasswordHasher {
  async hash(password) {
    const salt = randomBytes(16);
    const key = await deriveKey(password, salt, KEY_LENGTH, COST_OPTIONS);
    return `${salt.toString("base64")}:${key.toString("base64")}`;
  }

  async verify(password, storedHash) {
    const [salt, storedKey] = storedHash.split(":").map((part) => Buffer.from(part, "base64"));
    const key = await deriveKey(password, salt, KEY_LENGTH, COST_OPTIONS);
    return timingSafeEqual(key, storedKey);
  }
}
