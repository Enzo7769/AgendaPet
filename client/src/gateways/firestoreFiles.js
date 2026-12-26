// Guarda fotos y PDF dentro de Firestore, cortados en trozos, porque cada documento
// admite como máximo 1 MB. Se hace así porque el almacén de archivos de Firebase
// (Cloud Storage) exige un plan con tarjeta y Firestore no.
import { Bytes, collection, deleteDoc, doc, getDoc, getDocs, setDoc } from "firebase/firestore";
import { createIdentifier } from "../../../shared/identifiers.js";
import { GatewayError } from "./gatewayError.js";

const CHUNK_BYTES = 900_000;
const MAXIMUM_FILE_BYTES = 5 * 1024 * 1024;

export function createFirestoreFiles(database, getFilesCollection) {
  const urlByFileId = new Map();
  const getFileDocument = (fileId) => doc(getFilesCollection(), fileId);
  const getChunks = (fileId) => collection(getFileDocument(fileId), "chunks");

  async function readUrl(fileId) {
    const fileSnapshot = await getDoc(getFileDocument(fileId));
    if (!fileSnapshot.exists()) return null;
    const { contentType, chunkCount } = fileSnapshot.data();
    const chunkSnapshots = await Promise.all(Array.from({ length: chunkCount }, (_item, index) => getDoc(doc(getChunks(fileId), String(index)))));
    if (chunkSnapshots.some((snapshot) => !snapshot.exists())) return null;
    return URL.createObjectURL(new Blob(chunkSnapshots.map((snapshot) => snapshot.data().content.toUint8Array()), { type: contentType }));
  }

  async function deleteFile(fileId) {
    const { docs } = await getDocs(getChunks(fileId));
    await Promise.all(docs.map((chunk) => deleteDoc(chunk.ref)));
    await deleteDoc(getFileDocument(fileId));
    urlByFileId.delete(fileId);
  }

  return {
    async save(blob, name) {
      if (!navigator.onLine) throw new GatewayError("Para subir archivos necesitas internet.");
      if (blob.size > MAXIMUM_FILE_BYTES) throw new GatewayError("El archivo pesa más de 5 MB. Prueba con uno más liviano.");
      const fileId = createIdentifier();
      const content = new Uint8Array(await blob.arrayBuffer());
      const chunkCount = Math.ceil(content.length / CHUNK_BYTES);
      for (let index = 0; index < chunkCount; index += 1) {
        const chunk = content.slice(index * CHUNK_BYTES, (index + 1) * CHUNK_BYTES);
        await setDoc(doc(getChunks(fileId), String(index)), { content: Bytes.fromUint8Array(chunk) });
      }
      await setDoc(getFileDocument(fileId), { name: name.slice(0, 120), contentType: blob.type, sizeBytes: blob.size, chunkCount, createdAt: new Date().toISOString() });
      urlByFileId.set(fileId, Promise.resolve(URL.createObjectURL(blob)));
      return { id: fileId, name: name.slice(0, 120), contentType: blob.type };
    },

    // Entrega siempre la misma promesa por archivo, para no descargarlo cada vez que se dibuja.
    getUrl(fileId) {
      if (!urlByFileId.has(fileId)) {
        urlByFileId.set(fileId, readUrl(fileId).catch(() => {
          urlByFileId.delete(fileId);
          return null;
        }));
      }
      return urlByFileId.get(fileId);
    },

    delete: deleteFile,
    async deleteAll() {
      const { docs } = await getDocs(getFilesCollection());
      for (const file of docs) await deleteFile(file.id);
    },
  };
}
