// Lógica común de las versiones que guardan documentos directo desde la página (Claude y Firebase).
// "storage" dice cómo escuchar, escribir y borrar; aquí se arma el resto.
import { recordTypes } from "../../../shared/definitions.js";
import { createIdentifier } from "../../../shared/identifiers.js";
import { GatewayError } from "./gatewayError.js";

const SLOW_LOADING_MILLISECONDS = 10_000;
export const collectionNames = ["pets", ...recordTypes];

const getFileIds = (entity) => [entity.photoFileId, ...(entity.attachments ?? []).map((file) => file.id)].filter(Boolean);

export async function explainFailure(work, messagesByCode, fallbackMessage) {
  try {
    return await work();
  } catch (error) {
    if (error instanceof GatewayError) throw error;
    throw new GatewayError(messagesByCode[error?.code] ?? fallbackMessage);
  }
}

// storage: { isAvailable(), listen(name, onItems, onError), write(name, entity), remove(name, id), deleteFile(id), messagesByCode }
export function createLiveCollections(storage) {
  let collections = createEmptyCollections();
  let publish = () => {};

  function createEmptyCollections() {
    return Object.fromEntries(collectionNames.map((name) => [name, []]));
  }

  const getEverything = () => {
    const { pets, ...records } = collections;
    return { pets: [...pets], records: Object.fromEntries(Object.entries(records).map(([name, items]) => [name, [...items]])) };
  };

  function replaceInMemory(name, id, entity) {
    collections[name] = [...collections[name].filter((item) => item.id !== id), ...(entity ? [entity] : [])];
  }

  // Si un archivo no se puede borrar, el registro igual queda bien: no se molesta al usuario.
  const deleteFiles = (fileIds) => Promise.all(fileIds.map((fileId) => storage.deleteFile(fileId).catch(() => {})));

  async function saveEntity(name, entity) {
    const previousEntity = collections[name].find((item) => item.id === entity.id);
    const savedEntity = { ...entity, id: entity.id ?? createIdentifier(), createdAt: previousEntity?.createdAt ?? new Date().toISOString() };
    if (storage.isAvailable()) {
      await explainFailure(() => storage.write(name, savedEntity), storage.messagesByCode, "No se pudo guardar. Revisa tu conexión y prueba de nuevo.");
    }
    replaceInMemory(name, savedEntity.id, savedEntity);
    if (previousEntity) {
      const keptFileIds = new Set(getFileIds(savedEntity));
      await deleteFiles(getFileIds(previousEntity).filter((fileId) => !keptFileIds.has(fileId)));
    }
    return savedEntity;
  }

  async function deleteEntity(name, entity) {
    if (storage.isAvailable()) await explainFailure(() => storage.remove(name, entity.id), storage.messagesByCode, "No se pudo borrar. Prueba de nuevo.");
    replaceInMemory(name, entity.id, null);
    await deleteFiles(getFileIds(entity));
  }

  function listenToCollection(name) {
    return new Promise((resolve, reject) => {
      const stopListening = storage.listen(name, (items, isConfirmed) => {
        if (!isConfirmed && items.length === 0) return;
        collections[name] = items;
        publish();
        if (isConfirmed) resolve(() => stopListening());
      }, reject);
    });
  }

  return {
    async openData(onData) {
      collections = createEmptyCollections();
      publish = () => onData(getEverything());
      if (!storage.isAvailable()) {
        publish();
        return () => {};
      }
      const slowLoading = new Promise((_resolve, reject) => {
        setTimeout(() => reject(new GatewayError("Tus datos están tardando en llegar. Revisa tu conexión.")), SLOW_LOADING_MILLISECONDS);
      });
      const stopFunctions = await explainFailure(
        () => Promise.race([Promise.all(collectionNames.map(listenToCollection)), slowLoading]),
        storage.messagesByCode,
        "No pudimos traer tus datos. Revisa tu conexión y vuelve a abrir la página.",
      );
      return () => {
        publish = () => {};
        stopFunctions.forEach((stopListening) => stopListening());
      };
    },

    savePet: (pet) => saveEntity("pets", pet),
    async deletePet(pet) {
      for (const recordType of recordTypes) {
        for (const record of collections[recordType].filter((item) => item.petId === pet.id)) await deleteEntity(recordType, record);
      }
      await deleteEntity("pets", pet);
    },
    saveRecord: saveEntity,
    deleteRecord: deleteEntity,
  };
}
