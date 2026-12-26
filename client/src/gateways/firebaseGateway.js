// Conecta la página con Firebase: Authentication para las cuentas y Firestore para los datos.
import { initializeApp } from "firebase/app";
import {
  browserLocalPersistence, connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, EmailAuthProvider, indexedDBLocalPersistence, initializeAuth,
  reauthenticateWithCredential, sendPasswordResetEmail, signInWithEmailAndPassword, signOut, updatePassword, updateProfile,
} from "firebase/auth";
import {
  clearIndexedDbPersistence, collection, connectFirestoreEmulator, deleteDoc, doc, getDocs, initializeFirestore, onSnapshot, persistentLocalCache,
  persistentMultipleTabManager, setDoc, terminate, waitForPendingWrites,
} from "firebase/firestore";
import {
  findEmailError, findPasswordError, normalizeEmail, REPEATED_EMAIL_MESSAGE, validateAccount, WRONG_LOGIN_MESSAGE, WRONG_PASSWORD_MESSAGE,
} from "../../../shared/accountRules.js";
import { downloadInBrowser } from "../lib/downloads.js";
import { createFirestoreFiles } from "./firestoreFiles.js";
import { GatewayError } from "./gatewayError.js";
import { collectionNames, createLiveCollections, explainFailure } from "./liveCollections.js";

const CONFIGURATION_FILE = "./firebase-config.json";
const WRITE_CONFIRMATION_MILLISECONDS = 4000;
const PENDING_WRITES_MILLISECONDS = 8000;

const messagesByCode = {
  "auth/email-already-in-use": REPEATED_EMAIL_MESSAGE,
  "auth/invalid-credential": WRONG_LOGIN_MESSAGE,
  "auth/invalid-email": "Escribe un correo válido, como ana@correo.cl.",
  "auth/wrong-password": WRONG_LOGIN_MESSAGE,
  "auth/user-not-found": WRONG_LOGIN_MESSAGE,
  "auth/user-disabled": "Esta cuenta está desactivada.",
  "auth/too-many-requests": "Demasiados intentos. Espera unos minutos y prueba de nuevo.",
  "auth/network-request-failed": "No hay conexión. Revisa tu internet y prueba de nuevo.",
  "auth/operation-not-allowed": "Falta activar el ingreso con correo y contraseña en Firebase.",
  "auth/configuration-not-found": "Falta activar el ingreso con correo y contraseña en Firebase.",
  "permission-denied": "No tienes permiso para hacer esto. Cierra sesión y vuelve a entrar.",
  "resource-exhausted": "Se alcanzó el límite gratis de Firebase por hoy. Mañana vuelve a funcionar.",
  unavailable: "No hay conexión. Revisa tu internet y prueba de nuevo.",
};

const wait = (milliseconds, outcome) => new Promise((resolve) => { setTimeout(() => resolve(outcome), milliseconds); });

async function readConfiguration() {
  const response = await fetch(CONFIGURATION_FILE, { cache: "no-cache" }).catch(() => null);
  if (!response) throw new GatewayError("No hay conexión. Revisa tu internet y prueba de nuevo.");
  const configuration = await response.json().catch(() => null);
  if (!configuration?.apiKey) throw new GatewayError("Falta conectar la página con Firebase. Ejecuta: npm run firebase:publicar");
  return configuration;
}

export function createGateway() {
  let auth = null;
  let database = null;
  let files = null;

  async function connect() {
    if (auth) return;
    const { emulators, ...configuration } = await readConfiguration();
    const app = initializeApp(configuration);
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    auth.languageCode = "es";
    // La copia local permite ver y anotar sin señal; se sube sola cuando vuelve internet.
    database = initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) });
    if (emulators) {
      connectAuthEmulator(auth, emulators.auth, { disableWarnings: true });
      connectFirestoreEmulator(database, emulators.firestoreHost, emulators.firestorePort);
    }
    files = createFirestoreFiles(database, () => getCollection("files"));
  }

  const getCollection = (name) => collection(database, "users", auth.currentUser.uid, name);
  const describeUser = (user) => ({ id: user.uid, name: user.displayName ?? "", email: user.email });

  // Sin señal, Firestore guarda en el teléfono y no responde hasta reconectar: no se hace esperar al usuario.
  async function confirmWrite(write) {
    if (!navigator.onLine) {
      write.catch((error) => console.error("No se pudo sincronizar", error));
      return;
    }
    await Promise.race([write, wait(WRITE_CONFIRMATION_MILLISECONDS)]);
  }

  const liveCollections = createLiveCollections({
    messagesByCode,
    isAvailable: () => true,
    listen: (name, onItems, onError) => onSnapshot(getCollection(name), { includeMetadataChanges: true }, (snapshot) => {
      const isConfirmed = !snapshot.metadata.fromCache || !navigator.onLine;
      onItems(snapshot.docs.map((document) => ({ ...document.data(), id: document.id })), isConfirmed);
    }, onError),
    write: (name, entity) => confirmWrite(setDoc(doc(getCollection(name), entity.id), { ...entity })),
    remove: (name, id) => confirmWrite(deleteDoc(doc(getCollection(name), id))),
    deleteFile: (fileId) => files.delete(fileId),
  });

  async function runAuthAction(work, fieldName) {
    try {
      return await work();
    } catch (error) {
      const message = messagesByCode[error?.code] ?? "Algo falló. Prueba de nuevo.";
      const belongsToField = fieldName && ["auth/invalid-credential", "auth/wrong-password"].includes(error?.code);
      if (belongsToField) throw new GatewayError(WRONG_PASSWORD_MESSAGE, { fieldErrors: { [fieldName]: WRONG_PASSWORD_MESSAGE } });
      if (error?.code === "auth/email-already-in-use") throw new GatewayError(message, { fieldErrors: { email: message } });
      throw new GatewayError(message);
    }
  }

  const confirmIdentity = (password, fieldName) => runAuthAction(
    () => reauthenticateWithCredential(auth.currentUser, EmailAuthProvider.credential(auth.currentUser.email, password ?? "")),
    fieldName,
  );

  // Al salir se borra la copia local: en un computador compartido no queda nada de esta cuenta.
  async function closeAndForget() {
    await terminate(database);
    await clearIndexedDbPersistence(database).catch(() => {});
    location.reload();
    await new Promise(() => {}); // la página se está recargando
  }

  return {
    features: { accounts: true, passwordRecovery: true, subscription: false, printing: true, closeSheetsWithBackButton: true },
    ...liveCollections,

    async getSession() {
      await connect();
      await auth.authStateReady();
      return { user: auth.currentUser ? describeUser(auth.currentUser) : null, notice: null };
    },

    async register(account) {
      const { values, errors, isValid } = validateAccount(account);
      if (!isValid) throw new GatewayError("Revisa los datos marcados.", { fieldErrors: errors });
      return runAuthAction(async () => {
        const { user } = await createUserWithEmailAndPassword(auth, values.email, account.password);
        await updateProfile(user, { displayName: values.name });
        return { user: { ...describeUser(user), name: values.name } };
      });
    },

    async login({ email, password }) {
      if (findEmailError(email) || !password) throw new GatewayError(WRONG_LOGIN_MESSAGE);
      const { user } = await runAuthAction(() => signInWithEmailAndPassword(auth, normalizeEmail(email), password));
      return { user: describeUser(user) };
    },

    async recoverPassword({ email }) {
      const emailError = findEmailError(email);
      if (emailError) throw new GatewayError(emailError, { fieldErrors: { email: emailError } });
      await runAuthAction(() => sendPasswordResetEmail(auth, normalizeEmail(email)).catch((error) => {
        if (error.code !== "auth/user-not-found") throw error; // no se revela qué correos tienen cuenta
      }));
    },

    async logout() {
      const outcome = await Promise.race([waitForPendingWrites(database).then(() => "subido"), wait(PENDING_WRITES_MILLISECONDS, "pendiente")]);
      if (outcome === "pendiente") throw new GatewayError("Hay cambios que todavía no se suben. Conéctate a internet antes de cerrar sesión.");
      await signOut(auth);
      await closeAndForget();
    },

    async changePassword({ currentPassword, newPassword }) {
      await confirmIdentity(currentPassword, "currentPassword");
      const passwordError = findPasswordError(newPassword);
      if (passwordError) throw new GatewayError(passwordError, { fieldErrors: { newPassword: passwordError } });
      await runAuthAction(() => updatePassword(auth.currentUser, newPassword));
    },

    async deleteAccount(password) {
      await confirmIdentity(password, "password");
      await explainFailure(async () => {
        await files.deleteAll();
        for (const name of collectionNames) {
          const { docs } = await getDocs(getCollection(name));
          await Promise.all(docs.map((document) => deleteDoc(document.ref)));
        }
      }, messagesByCode, "No se pudo borrar todo. Revisa tu conexión y prueba de nuevo.");
      await runAuthAction(() => deleteUser(auth.currentUser));
      await closeAndForget();
    },

    uploadFile: (blob, name) => explainFailure(() => files.save(blob, name), messagesByCode, "No se pudo subir el archivo. Prueba de nuevo."),
    getFileUrl: (fileId) => files.getUrl(fileId),
    downloadFile: async (blob, filename) => downloadInBrowser(blob, filename),
  };
}
