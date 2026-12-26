// Publica AgendaDog en Firebase de principio a fin. Se puede repetir para subir cambios.
// Uso: npm run firebase:publicar   (o doble clic en publicar-en-firebase.bat)
//   Con "-- --nuevo" crea un proyecto nuevo sin preguntar.
//   En Google Cloud Shell no pide iniciar sesión, porque ahí ya entraste.
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";
import { verifyProject } from "./verify.js";

const projectFolder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const savedProjectFile = path.join(projectFolder, ".firebaserc");
const configurationFile = path.join(projectFolder, "dist-firebase", "firebase-config.json");
const FIREBASE_TOOL = process.env.FIREBASE_TOOL ?? "npx --yes firebase-tools@16";
const ATTEMPTS = 4;
const RETRY_MILLISECONDS = Number(process.env.RETRY_MILLISECONDS ?? 30_000);
const PROJECT_ID_PATTERN = /^[a-z][a-z0-9-]{4,28}[a-z0-9]$/;

const createsNewProject = process.argv.includes("--nuevo");
const isCloudShell = process.env.CLOUD_SHELL === "true";

const showStep = (text) => console.log(`\n==> ${text}`);

// Usa la terminal del sistema porque en Windows "npx" y "npm" son archivos .cmd.
function run(command, { capturesOutput = false } = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, { cwd: projectFolder, shell: true, stdio: ["inherit", capturesOutput ? "pipe" : "inherit", "inherit"] });
    let output = "";
    child.stdout?.on("data", (data) => { output += data; });
    child.on("error", reject);
    child.on("close", (exitCode) => (exitCode === 0 ? resolve(output) : reject(new Error(`Falló: ${command}`))));
  });
}

async function readFromFirebase(command) {
  const output = await run(`${FIREBASE_TOOL} ${command} --json`, { capturesOutput: true });
  return JSON.parse(output.slice(output.indexOf("{"))).result;
}

async function ask(question) {
  const terminal = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await terminal.question(question);
  terminal.close();
  return answer.trim();
}

async function createProject() {
  const projectId = `agendadog-${randomBytes(3).toString("hex")}`;
  showStep(`Creando el proyecto ${projectId}`);
  try {
    await run(`${FIREBASE_TOOL} projects:create ${projectId} --display-name AgendaDog`);
  } catch {
    throw new Error("No se pudo crear el proyecto. Si es tu primera vez en Firebase, entra a https://console.firebase.google.com, acepta los términos, crea ahí un proyecto (sin Google Analytics) y vuelve a ejecutar esto.");
  }
  return projectId;
}

async function chooseProject() {
  if (existsSync(savedProjectFile)) {
    const savedProjectId = JSON.parse(await readFile(savedProjectFile, "utf8")).projects?.default;
    if (savedProjectId) return savedProjectId;
  }
  if (createsNewProject) return createProject();
  const projects = await readFromFirebase("projects:list");
  console.log("\n  0. Crear un proyecto nuevo para AgendaDog (recomendado)");
  projects.forEach((project, index) => console.log(`  ${index + 1}. ${project.displayName} (${project.projectId})`));
  const answer = await ask("\n¿Dónde la publicamos? Escribe el número y Enter [0]: ");
  const position = Number(answer || 0);
  if (!Number.isInteger(position) || position < 0 || position > projects.length) throw new Error("Ese número no está en la lista.");
  if (position === 0) return createProject();

  const chosenProjectId = projects[position - 1].projectId;
  const confirmation = await ask(`Esto reemplaza la página y las reglas de Firestore que tenga ${chosenProjectId}. Escribe SI para seguir: `);
  if (!/^s[ií]$/i.test(confirmation)) throw new Error("Cancelado. No se cambió nada.");
  return chosenProjectId;
}

async function getWebConfiguration(projectId) {
  let [webApp] = await readFromFirebase(`apps:list WEB --project ${projectId}`);
  webApp ??= await readFromFirebase(`apps:create WEB AgendaDog --project ${projectId}`);
  const { sdkConfig, fileContents } = await readFromFirebase(`apps:sdkconfig WEB ${webApp.appId} --project ${projectId}`);
  const configuration = sdkConfig ?? JSON.parse(fileContents);
  if (!configuration.apiKey) throw new Error("Firebase no entregó la configuración de la página. Espera un minuto y prueba de nuevo.");
  return configuration;
}

// En un proyecto nuevo, Google puede tardar un par de minutos en activar cada servicio y las reglas.
async function retry(work) {
  for (let attempt = 1; ; attempt += 1) {
    try {
      return await work();
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
      console.log(`\nFirebase todavía está preparando el proyecto. Nuevo intento en ${RETRY_MILLISECONDS / 1000} segundos (${attempt + 1} de ${ATTEMPTS}).`);
      await new Promise((resolve) => { setTimeout(resolve, RETRY_MILLISECONDS); });
    }
  }
}

async function publish() {
  if (!isCloudShell) {
    showStep("Entrar con tu cuenta de Google (se abre el navegador)");
    await run(`${FIREBASE_TOOL} login`);
  }

  showStep("Elegir el proyecto de Firebase");
  const projectId = await chooseProject();
  if (!PROJECT_ID_PATTERN.test(projectId)) throw new Error("El nombre del proyecto guardado no es válido. Borra el archivo .firebaserc y prueba de nuevo.");
  await writeFile(savedProjectFile, `${JSON.stringify({ projects: { default: projectId } }, null, 2)}\n`);

  showStep("Conectar la página con el proyecto");
  const configuration = await retry(() => getWebConfiguration(projectId));

  showStep("Construir la página");
  await run("npm run build:firebase");
  await writeFile(configurationFile, JSON.stringify(configuration, null, 2));

  showStep("Publicar: login, base de datos y página");
  await retry(() => run(`${FIREBASE_TOOL} deploy --only auth,firestore,hosting --project ${projectId}`));

  showStep("Comprobar que todo funciona y que nadie ve datos ajenos");
  await retry(() => verifyProject(configuration));

  console.log(`\nLista. Tu página está en: https://${projectId}.web.app\n`);
}

publish().then(() => process.exit(0), (error) => {
  console.error(`\n${error.message}\n`);
  process.exit(1);
});
