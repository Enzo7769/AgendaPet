// Conecta la página con el almacenamiento de Claude, para la versión publicada ahí.
// La persona ya entró con su cuenta de Claude, así que aquí no se pide ninguna clave.
import { createIdentifier } from "../../../shared/identifiers.js";
import { GatewayError } from "./gatewayError.js";
import { createLiveCollections, explainFailure } from "./liveCollections.js";

const messagesByCode = {
  quota_exceeded: "Se llenó el espacio. Borra registros o fotos antiguas para seguir.",
  invalid_argument: "No se pudo guardar. Puede que solo tengas permiso para mirar esta página.",
  resource_exhausted: "Vas muy rápido. Espera unos segundos y prueba de nuevo.",
};

const useCapability = async (name) => (await window.claude?.use?.(name).catch(() => null)) ?? null;

export function createGateway() {
  const temporaryFileUrls = new Map();
  let database = null;
  let assets = null;
  let downloads = null;
  let ownerPath = null;

  const getCollection = (name) => database.collection(`${ownerPath}/lists/${name}`);

  const liveCollections = createLiveCollections({
    messagesByCode,
    isAvailable: () => Boolean(database),
    listen: (name, onItems, onError) => getCollection(name).onSnapshot((snapshot) => {
      onItems(snapshot.docs.map((document) => ({ ...structuredClone(document.data()), id: document.id })), !snapshot.metadata.fromCache);
    }, onError),
    write: (name, entity) => getCollection(name).doc(entity.id).set({ ...entity }),
    remove: (name, id) => getCollection(name).doc(id).delete(),
    deleteFile: async (fileId) => assets?.delete(fileId),
  });

  return {
    features: { accounts: false, passwordRecovery: false, subscription: false, printing: false, closeSheetsWithBackButton: false },
    ...liveCollections,

    async getSession() {
      const [availableDatabase, userAccess] = await Promise.all([useCapability("db"), useCapability("user")]);
      const userId = await userAccess?.id().catch(() => null);
      if (availableDatabase && userId) {
        database = availableDatabase;
        ownerPath = `data/users/${userId}`;
      }
      [assets, downloads] = await Promise.all([useCapability("assets"), useCapability("downloads")]);
      const notice = database ? null : "Modo de prueba: lo que anotes se pierde al cerrar. Entra con tu cuenta de Claude para guardarlo.";
      return { user: { id: userId ?? "prueba", name: "", email: "" }, notice };
    },

    async uploadFile(blob, name) {
      if (!database) {
        const temporaryId = createIdentifier();
        temporaryFileUrls.set(temporaryId, URL.createObjectURL(blob));
        return { id: temporaryId, name, contentType: blob.type };
      }
      if (!assets) throw new GatewayError("Aquí solo el dueño de la página puede subir archivos.");
      const uploadedFile = await explainFailure(() => assets.upload(blob), messagesByCode, "No se pudo subir el archivo. Prueba de nuevo.");
      return { id: uploadedFile.id, name, contentType: blob.type };
    },
    getFileUrl: (fileId) => temporaryFileUrls.get(fileId) ?? `/_blob/${encodeURIComponent(fileId)}`,

    async downloadFile(blob, filename) {
      if (!downloads) throw new GatewayError("Aquí no se pueden descargar archivos.");
      try {
        await downloads.save({ filename, data: blob });
      } catch {
        throw new GatewayError("El archivo no se descargó.");
      }
    },
  };
}
