// Prueba el proyecto ya publicado con dos cuentas temporales, que se borran al terminar.
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { deleteApp, initializeApp } from "firebase/app";
import { connectAuthEmulator, createUserWithEmailAndPassword, deleteUser, getAuth, inMemoryPersistence, setPersistence } from "firebase/auth";
import { Bytes, connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, setDoc, setLogLevel } from "firebase/firestore/lite";

setLogLevel("silent"); // los rechazos son parte de la prueba, no hace falta mostrarlos

async function createVisitor(configuration, visitorName) {
  const app = initializeApp(configuration, visitorName);
  const auth = getAuth(app);
  await setPersistence(auth, inMemoryPersistence);
  if (configuration.emulators) connectAuthEmulator(auth, configuration.emulators.auth, { disableWarnings: true });
  const email = `prueba-${randomBytes(6).toString("hex")}@example.com`;
  const { user } = await createUserWithEmailAndPassword(auth, email, randomBytes(18).toString("base64"));
  const database = getFirestore(app);
  if (configuration.emulators) connectFirestoreEmulator(database, configuration.emulators.firestoreHost, configuration.emulators.firestorePort);
  return { app, user, database };
}

const isForbidden = (work, message) => assert.rejects(work, (error) => error.code === "permission-denied", message);

export async function verifyProject(configuration) {
  const visitors = [];
  try {
    visitors.push(await createVisitor(configuration, "prueba-uno"));
    visitors.push(await createVisitor(configuration, "prueba-dos"));
    const [owner, stranger] = visitors;
    console.log("  bien  se pueden crear cuentas");

    const petPath = `users/${owner.user.uid}/pets/prueba`;
    const chunkPath = `users/${owner.user.uid}/files/prueba/chunks/0`;
    await setDoc(doc(owner.database, petPath), { name: "Prueba" });
    await setDoc(doc(owner.database, chunkPath), { content: Bytes.fromUint8Array(new Uint8Array([1, 2, 3])) });
    assert.equal((await getDoc(doc(owner.database, petPath))).data().name, "Prueba");
    console.log("  bien  cada persona guarda y lee lo suyo");

    await isForbidden(() => getDoc(doc(stranger.database, petPath)), "Otra persona pudo leer datos ajenos");
    await isForbidden(() => setDoc(doc(stranger.database, petPath), { name: "Robado" }), "Otra persona pudo cambiar datos ajenos");
    await isForbidden(() => getDoc(doc(stranger.database, chunkPath)), "Otra persona pudo leer archivos ajenos");
    await isForbidden(() => setDoc(doc(owner.database, `users/${owner.user.uid}/otra-cosa/prueba`), { name: "x" }), "Se pudo guardar fuera de lo permitido");
    console.log("  bien  nadie ve ni cambia datos ajenos");

    await deleteDoc(doc(owner.database, chunkPath));
    await deleteDoc(doc(owner.database, petPath));
  } catch (error) {
    throw new Error(`La página se publicó, pero falló la comprobación (${error.message}). Vuelve a ejecutar esto en unos minutos. Si sigue igual, no la compartas todavía.`, { cause: error });
  } finally {
    for (const visitor of visitors) {
      await deleteUser(visitor.user).catch(() => {});
      await deleteApp(visitor.app);
    }
  }
}
