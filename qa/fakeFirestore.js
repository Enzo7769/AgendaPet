// Firestore simulado en memoria, solo para pruebas. Guarda en localStorage para sobrevivir a una recarga.
// Es estricto a propósito: rechaza lo mismo que rechaza el real (undefined, documentos enormes, rutas mal hechas).
const MAXIMUM_DOCUMENT_BYTES = 1_048_487;
const listeners = new Set();
const readAll = () => JSON.parse(localStorage.getItem("fakeFirestore") ?? "{}");

export class Bytes {
  constructor(content) { this.content = content; }
  static fromUint8Array(content) { return new Bytes(content); }
  static fromBase64String(text) { return new Bytes(Uint8Array.from(atob(text), (character) => character.charCodeAt(0))); }
  toBase64() { return btoa(Array.from(this.content, (byte) => String.fromCharCode(byte)).join("")); }
  toUint8Array() { return this.content; }
}
const encode = (data) => JSON.stringify(data, (name, value) => {
  if (value === undefined) throw new Error(`Unsupported field value: undefined (${name})`);
  if (value instanceof Bytes) return { bytes: value.toBase64() };
  return value;
});
const decode = (text) => JSON.parse(text, (_name, value) => (value?.bytes ? Bytes.fromBase64String(value.bytes) : value));

const buildReference = (parent, segments, isDocument) => {
  const referencePath = [parent.path, ...segments].filter(Boolean).join("/");
  if ((referencePath.split("/").length % 2 === 0) !== isDocument) throw new Error(`Ruta inválida: ${referencePath}`);
  return { path: referencePath, id: referencePath.split("/").at(-1) };
};
export const collection = (parent, ...segments) => buildReference(parent, segments, false);
export const doc = (parent, ...segments) => buildReference(parent, segments, true);

const buildSnapshot = (reference) => {
  const text = readAll()[reference.path];
  return { id: reference.id, ref: reference, exists: () => text !== undefined, data: () => (text === undefined ? undefined : decode(text)) };
};
const listDocuments = (reference) => Object.keys(readAll())
  .filter((documentPath) => documentPath.startsWith(`${reference.path}/`) && documentPath.split("/").length === reference.path.split("/").length + 1)
  .map((documentPath) => buildSnapshot({ path: documentPath, id: documentPath.split("/").at(-1) }));

function saveAll(documents) {
  localStorage.setItem("fakeFirestore", JSON.stringify(documents));
  setTimeout(() => listeners.forEach((notify) => notify()), 5);
}
export async function setDoc(reference, data) {
  const text = encode(data);
  if (new Blob([data.content instanceof Bytes ? data.content.toUint8Array() : text]).size > MAXIMUM_DOCUMENT_BYTES) throw new Error("Documento demasiado grande");
  saveAll({ ...readAll(), [reference.path]: text });
}
export async function deleteDoc(reference) {
  const { [reference.path]: _deleted, ...documents } = readAll();
  saveAll(documents);
}
export const getDoc = async (reference) => buildSnapshot(reference);
export const getDocs = async (reference) => ({ docs: listDocuments(reference) });
export function onSnapshot(reference, _options, next) {
  const notify = () => next({ docs: listDocuments(reference), metadata: { fromCache: false } });
  setTimeout(notify, 10);
  listeners.add(notify);
  return () => listeners.delete(notify);
}
export const initializeFirestore = () => ({ path: "" });
export const persistentLocalCache = () => ({});
export const persistentMultipleTabManager = () => ({});
export const connectFirestoreEmulator = () => {};
export const waitForPendingWrites = async () => {};
export const terminate = async () => listeners.clear();
export const clearIndexedDbPersistence = async () => {};
