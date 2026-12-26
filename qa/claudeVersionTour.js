// Prueba la versión que se publica en Claude, con un almacenamiento simulado que se porta como el real.
// Uso: npm run build:claude && node qa/claudeVersionTour.js
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createServer } from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { getToday } from "../shared/dates.js";
import { createExampleData } from "../shared/exampleData.js";

const folder = path.join(path.dirname(fileURLToPath(import.meta.url)), "../dist-claude");
const contentTypes = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2" };
const server = createServer(async (request, response) => {
  const filePath = path.join(folder, new URL(request.url, "http://localhost").pathname.replace(/\/$/, "/index.html"));
  try {
    const content = await readFile(filePath);
    response.writeHead(200, { "Content-Type": contentTypes[path.extname(filePath)] ?? "application/octet-stream" }).end(content);
  } catch {
    response.writeHead(404).end();
  }
});
await new Promise((resolve) => server.listen(0, resolve));
const address = `http://localhost:${server.address().port}/`;

function installFakeClaude() {
  const readDocuments = () => JSON.parse(localStorage.getItem("documents") ?? "{}");
  const listeners = new Map();
  const deepFreeze = (value) => { if (value && typeof value === "object") Object.values(value).forEach(deepFreeze); return Object.freeze(value); };
  const buildSnapshot = (collectionPath, fromCache) => {
    const docs = Object.entries(readDocuments()).filter(([documentPath]) => documentPath.startsWith(`${collectionPath}/`))
      .map(([documentPath, data]) => ({ id: documentPath.split("/").at(-1), exists: true, data: () => deepFreeze(data) }));
    return { docs, size: docs.length, empty: docs.length === 0, metadata: { fromCache } };
  };
  const write = (documentPath, data) => {
    const documents = readDocuments();
    if (data) documents[documentPath] = data; else delete documents[documentPath];
    localStorage.setItem("documents", JSON.stringify(documents));
    const collectionPath = documentPath.split("/").slice(0, -1).join("/");
    setTimeout(() => listeners.get(collectionPath)?.(buildSnapshot(collectionPath, false)), 5);
  };
  const capabilities = {
    user: { id: async () => "viewer-1" },
    db: {
      collection(collectionPath) {
        if (collectionPath.split("/").length % 2 === 0) throw new TypeError("ruta de colección inválida");
        return {
          doc: (id) => ({ set: async (data) => write(`${collectionPath}/${id}`, structuredClone(data)), delete: async () => write(`${collectionPath}/${id}`, null) }),
          onSnapshot(next) {
            listeners.set(collectionPath, next);
            setTimeout(() => next(buildSnapshot(collectionPath, true)), 1);
            setTimeout(() => next(buildSnapshot(collectionPath, false)), 20);
            return () => listeners.delete(collectionPath);
          },
        };
      },
    },
    assets: { upload: async (blob) => ({ id: `asset-${Date.now()}`, url: "", sizeBytes: blob.size }), delete: async (id) => { window.deletedAssets = [...(window.deletedAssets ?? []), id]; } },
    downloads: { save: async ({ filename, data }) => { window.savedFile = { filename, text: await data.text() }; } },
  };
  window.claude = { use: async (name) => (new URLSearchParams(location.search).has("sin-cuenta") ? null : capabilities[name] ?? null) };
}

const browser = await chromium.launch();
const problems = [];
const openPage = async (query = "") => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, locale: "es-CL", timezoneId: "America/Santiago", reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", (error) => problems.push(error.message));
  await page.addInitScript(installFakeClaude);
  await page.goto(address + query).catch((error) => problems.push(error.message));
  return page;
};

const example = createExampleData(getToday());
const expectedCount = 1 + Object.values(example.records).flat().length;

const page = await openPage();
const sheet = page.locator("dialog[open]");
await page.getByRole("button", { name: "Ver con un perro de ejemplo" }).click();
await page.locator(".pet-link").waitFor();
await page.waitForFunction((expectedCount) => Object.keys(JSON.parse(localStorage.getItem("documents"))).length === expectedCount, expectedCount);
await page.reload();
await page.locator(".pet-link").filter({ hasText: "Toby" }).waitFor();
console.log("  bien  los datos siguen ahí al recargar");

await page.locator(".event-row").first().click();
await sheet.getByRole("button", { name: "Agregar al iPhone u otro" }).click();
await page.waitForFunction(() => window.savedFile?.text.includes("BEGIN:VEVENT"));
console.log("  bien  descarga el archivo de calendario");
await sheet.getByRole("button", { name: "Cerrar" }).click();

await page.locator(".pet-link").click();
await page.getByRole("button", { name: "Editar" }).click();
await page.locator("#field-photo").setInputFiles({ name: "foto.png", mimeType: "image/png", buffer: await readFile(path.join(folder, "../client/public/icono-192.png")) });
await sheet.getByAltText("Foto elegida").waitFor();
await page.locator("#field-name").fill("Tobías");
await sheet.getByRole("button", { name: "Guardar" }).click();
await page.getByRole("heading", { name: "Tobías", exact: true }).waitFor();
assert.match(await page.locator(".pet-header img").getAttribute("src"), /^\/_blob\/asset-/);
console.log("  bien  edita y pone foto");

await page.getByRole("button", { name: "Editar" }).click();
await sheet.getByRole("button", { name: "Borrar perro" }).click();
await sheet.getByRole("button", { name: "Borrar a Tobías" }).click();
await page.getByText("¿A quién vamos a cuidar?").waitFor();
await page.waitForFunction(() => localStorage.getItem("documents") === "{}" && window.deletedAssets?.length === 1);
console.log("  bien  borrar el perro no deja nada guardado");

await page.evaluate(() => { location.hash = "cuenta"; });
assert.equal(await page.locator("input[type=password]").count(), 0);
await page.getByText("Entraste con tu cuenta de Claude.").waitFor();
console.log("  bien  esta versión no pide claves");

const signedOutPage = await openPage("?sin-cuenta");
await signedOutPage.getByText("Modo de prueba").waitFor();
await signedOutPage.getByRole("button", { name: "Ver con un perro de ejemplo" }).click();
await signedOutPage.locator(".pet-link").waitFor();
console.log("  bien  sin cuenta funciona en modo de prueba y lo avisa");

await browser.close();
server.close();
console.log(`${problems.length} errores en la página`);
problems.forEach((problem) => console.log(`- ${problem}`));
process.exitCode = problems.length ? 1 : 0;
