// Identificador aleatorio corto, sin guiones, apto para direcciones.
export function createIdentifier() {
  const bytes = globalThis.crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
