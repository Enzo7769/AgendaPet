// Prueba la versión de Firebase en un navegador, con el emulador oficial de cuentas y de Hosting.
//   1. Recorrido completo con un Firestore simulado (no necesita Java).
//   2. El SDK real de Firestore trabajando sin señal: guarda en el teléfono y sigue ahí al recargar.
// Uso: node qa/firebaseTour.js
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { build } from "vite";

const qaFolder = path.dirname(fileURLToPath(import.meta.url));
const projectFolder = path.join(qaFolder, "..");
const testFolder = path.join(projectFolder, "dist-prueba");
const FIREBASE_TOOL = process.env.FIREBASE_TOOL ?? "npx --yes firebase-tools@16";
const configuration = { apiKey: "demo-key", projectId: "demo-agendadog", authDomain: "localhost", emulators: { auth: "http://127.0.0.1:9099", firestoreHost: "127.0.0.1", firestorePort: 8080 } };
const problems = [];

async function buildVersion(versionName, usesFakeFirestore) {
  const outputFolder = path.join(testFolder, versionName);
  await build({
    configFile: path.join(projectFolder, "client/vite.config.js"), mode: "firebase", logLevel: "warn",
    build: { outDir: outputFolder },
    ...(usesFakeFirestore && { resolve: { alias: { "firebase/firestore": path.join(qaFolder, "fakeFirestore.js") } } }),
  });
  await writeFile(path.join(outputFolder, "firebase-config.json"), JSON.stringify(configuration));
}

// Usa las mismas cabeceras de seguridad de producción; solo agrega permiso para hablar con los emuladores.
async function startEmulators() {
  const { hosting } = JSON.parse(await readFile(path.join(projectFolder, "firebase.json"), "utf8"));
  const testConfiguration = JSON.stringify({ hosting: { ...hosting, public: "." }, emulators: { auth: { port: 9099 }, hosting: { port: 5055 }, ui: { enabled: false }, singleProjectMode: false } })
    .replace("connect-src 'self'", "connect-src 'self' http://127.0.0.1:9099 http://127.0.0.1:8080");
  await writeFile(path.join(testFolder, "firebase.json"), testConfiguration);
  const emulators = spawn(`${FIREBASE_TOOL} emulators:start --only auth,hosting --project demo-agendadog`, { cwd: testFolder, shell: true, detached: process.platform !== "win32" });
  await new Promise((resolve, reject) => {
    let output = "";
    const readOutput = (data) => { output += data; if (output.includes("All emulators ready")) resolve(); };
    emulators.stdout.on("data", readOutput);
    emulators.stderr.on("data", readOutput);
    emulators.on("close", () => reject(new Error(output)));
  });
  return () => (process.platform === "win32" ? spawn(`taskkill /pid ${emulators.pid} /T /F`, { shell: true }) : process.kill(-emulators.pid, "SIGINT"));
}

async function openPage(browser, versionName, prepare) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-CL", timezoneId: "America/Santiago", reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  page.on("pageerror", (error) => problems.push(`${versionName}: ${error.message}`));
  page.on("console", (message) => { if (/Content Security Policy/i.test(message.text())) problems.push(`${versionName}: ${message.text()}`); });
  if (prepare) await page.addInitScript(prepare);
  await page.goto(`http://127.0.0.1:5055/${versionName}/`);
  return page;
}

async function register(page, name) {
  await page.getByLabel("Tu nombre").fill(name);
  await page.getByLabel("Correo").fill(`${name.toLowerCase()}@correo.cl`);
  await page.getByLabel("Contraseña", { exact: true }).fill("clave-segura-1");
  await page.getByRole("button", { name: "Crear mi cuenta" }).click();
}

async function tourWithFakeFirestore(browser) {
  const page = await openPage(browser, "simulada", () => {
    const createObjectUrl = URL.createObjectURL.bind(URL);
    window.blobSizes = new Map();
    URL.createObjectURL = (blob) => {
      const address = createObjectUrl(blob);
      window.blobSizes.set(address, blob.size);
      return address;
    };
  });
  const sheet = page.locator("dialog[open]");
  const click = (name, scope = page) => scope.getByRole("button", { name, exact: true }).click();
  await click("Crear mi cuenta");
  await page.getByText("Usa al menos 8 caracteres.").waitFor();
  await register(page, "Ana");
  await click("Ver con un perro de ejemplo");
  await page.locator(".pet-link").filter({ hasText: "Toby" }).waitFor();
  await page.getByRole("button", { name: "Agregar otro perro" }).waitFor();
  console.log("  bien  crear cuenta y cargar datos");

  await page.locator(".pet-link").click();
  await click("Editar");
  await page.locator("#field-photo").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: await readFile(path.join(projectFolder, "client/public/icono-512.png")) });
  await sheet.getByAltText("Foto elegida").waitFor();
  await click("Guardar");
  await page.reload();
  assert.ok(await page.locator(".pet-header img").evaluate((image) => image.decode().then(() => image.naturalWidth)) > 0);
  console.log("  bien  la foto se arma de nuevo al recargar");

  const largeContent = Buffer.concat([Buffer.from("%PDF-1.4 "), Buffer.alloc(1_900_000, "x")]);
  await page.getByRole("button", { name: "Anotar", exact: true }).click();
  await click("Examen", sheet);
  await page.locator("#field-examType").selectOption("Ecografía");
  await page.locator("#field-attachments").setInputFiles({ name: "informe.pdf", mimeType: "application/pdf", buffer: largeContent });
  await sheet.getByText("informe.pdf").waitFor();
  await click("Guardar");
  await sheet.waitFor({ state: "hidden" });
  await page.evaluate(() => { location.hash += "-examenes"; });
  await page.reload();
  await page.waitForFunction(() => document.querySelector(".attachments a")?.href.startsWith("blob:"));
  const rebuiltBytes = await page.evaluate(() => window.blobSizes.get(document.querySelector(".attachments a").href));
  assert.equal(rebuiltBytes, largeContent.length);
  console.log("  bien  un PDF grande se corta en trozos y se vuelve a unir igual");

  await page.evaluate(() => { location.hash = "cuenta"; });
  await click("Cambiar contraseña");
  await sheet.getByLabel("Contraseña actual").fill("no-es-esta");
  await sheet.getByLabel("Contraseña nueva").fill("clave-nueva-22");
  await sheet.locator("button[type=submit]").click();
  await sheet.getByText("Esa no es tu contraseña actual.").waitFor();
  await sheet.getByLabel("Contraseña actual").fill("clave-segura-1");
  await sheet.locator("button[type=submit]").click();
  await sheet.waitFor({ state: "hidden" });
  await click("Cerrar sesión");
  await page.getByRole("heading", { name: "Crea tu cuenta" }).waitFor();
  console.log("  bien  cambiar contraseña y cerrar sesión");

  await click("Iniciar sesión");
  await page.getByLabel("Correo").fill("ana@correo.cl");
  await page.getByLabel("Contraseña", { exact: true }).fill("clave-segura-1");
  await click("Iniciar sesión");
  await page.getByText("El correo o la contraseña no coinciden.").waitFor();
  await click("Olvidé mi contraseña");
  await page.getByLabel("Correo").fill("ana@correo.cl");
  await click("Enviarme el correo");
  await page.getByText("te llegará un enlace").waitFor();
  const { oobCodes } = await (await fetch("http://127.0.0.1:9099/emulator/v1/projects/demo-agendadog/oobCodes")).json();
  assert.equal(oobCodes.at(-1).requestType, "PASSWORD_RESET");
  await page.screenshot({ path: path.join(qaFolder, "capturas/firebase-recuperar.png") });
  console.log("  bien  recuperar la contraseña por correo");

  await click("Crear una cuenta").catch(() => {});
  await page.reload();
  await register(page, "Ana");
  await page.getByText("Ya hay una cuenta con este correo.").waitFor();
  await click("Iniciar sesión");
  await page.getByLabel("Correo").fill("ana@correo.cl");
  await page.getByLabel("Contraseña", { exact: true }).fill("clave-nueva-22");
  await click("Iniciar sesión");
  await page.locator(".navigation").waitFor();
  await page.evaluate(() => { location.hash = "cuenta"; });
  await click("Borrar mi cuenta");
  await sheet.getByLabel("Tu contraseña").fill("clave-nueva-22");
  await sheet.locator("button[type=submit]").click();
  await page.getByRole("heading", { name: "Crea tu cuenta" }).waitFor();
  assert.equal(await page.evaluate(() => localStorage.getItem("fakeFirestore")), "{}");
  console.log("  bien  borrar la cuenta no deja datos, archivos ni trozos");
}

async function tourWithRealSdk(browser) {
  const page = await openPage(browser, "real", () => Object.defineProperty(Navigator.prototype, "onLine", { get: () => false }));
  const sheet = page.locator("dialog[open]");
  await register(page, "Beto");
  await page.getByRole("button", { name: "Agregar mi perro" }).click();
  await page.locator("#field-name").fill("Kira");
  await sheet.getByRole("button", { name: "Guardar" }).click();
  await page.getByRole("heading", { name: "Kira", exact: true }).waitFor();
  await page.getByRole("button", { name: "Anotar", exact: true }).click();
  await sheet.getByRole("button", { name: "Peso y estatura" }).click();
  await page.locator("#field-weightKg").fill("21,5");
  await sheet.getByRole("button", { name: "Guardar" }).click();
  await sheet.waitFor({ state: "hidden" });
  await page.reload();
  await page.locator(".pet-numbers").getByText("21,5 kg").waitFor();
  console.log("  bien  sin señal guarda en el teléfono y sigue ahí al recargar (SDK real)");
}

await mkdir(path.join(qaFolder, "capturas"), { recursive: true });
await buildVersion("simulada", true);
await buildVersion("real", false);
const stopEmulators = await startEmulators();
const browser = await chromium.launch();
for (const tour of [tourWithFakeFirestore, tourWithRealSdk]) await tour(browser).catch((error) => problems.push(error.stack));
await browser.close();
stopEmulators();
console.log(`${problems.length} problemas`);
problems.forEach((problem) => console.log(`- ${problem}`));
process.exit(problems.length ? 1 : 0);
