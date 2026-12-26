// Recorrido completo en un navegador real, como lo haría una persona en su celular.
// Uso: npm run build && cd qa && npm install && npx playwright install chromium && npm run qa
import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "playwright";
import { addDays, getToday } from "../shared/dates.js";
import { startTestServer } from "../tests/api/startTestServer.js";

const screenshotsFolder = path.join(path.dirname(fileURLToPath(import.meta.url)), "capturas");
const devices = [
  { name: "celular-chico", viewport: { width: 320, height: 568 } },
  { name: "celular", viewport: { width: 390, height: 844 } },
  { name: "celular-oscuro", viewport: { width: 412, height: 915 }, scheme: "dark" },
  { name: "celular-acostado", viewport: { width: 740, height: 360 } },
  { name: "tablet", viewport: { width: 768, height: 1024 } },
  { name: "computador", viewport: { width: 1280, height: 850 } },
];
const PHOTO = await readFile(path.join(screenshotsFolder, "../../client/public/icono-512.png"));

const problems = [];
let checkCount = 0;
async function check(name, work) {
  checkCount += 1;
  try {
    await work();
    console.log(`  bien  ${name}`);
  } catch (error) {
    problems.push(`${name}: ${error.message.split("\n")[0]}`);
    console.log(`  MAL   ${name}\n        ${error.message.split("\n").slice(0, 4).join("\n        ")}`);
  }
}

// Nada se sale de la pantalla y todo lo que se toca tiene un tamaño cómodo.
const inspectLayout = (page) => page.evaluate(() => {
  const describe = (element) => `${element.tagName}.${element.className?.baseVal ?? element.className} "${element.textContent.trim().slice(0, 25)}"`;
  const isVisible = (element) => element.checkVisibility() && element.getBoundingClientRect().width > 0;
  const scope = document.querySelector("dialog[open]") ?? document;
  const smallTargets = [...scope.querySelectorAll("button, a, select, input:not([type=file], [type=checkbox])")].filter(isVisible)
    .filter((element) => element.getBoundingClientRect().height < 40).map(describe);
  const isInsideScroller = (element) => element.closest(".filter-row, .pet-choice, .section-link-text, .attachment-document, .portrait, .chart, .file-button");
  const overflowing = [...scope.querySelectorAll("body *")].concat(scope === document ? [] : [...scope.querySelectorAll("*")]).filter(isVisible).filter((element) => !isInsideScroller(element) && !element.closest("svg"))
    .filter((element) => { const box = element.getBoundingClientRect(); return box.right > innerWidth + 1 || box.left < -1; }).map(describe);
  const clippedTexts = [...scope.querySelectorAll("button, a, h1, h2, h3, dd, p")].filter(isVisible)
    .filter((element) => !isInsideScroller(element) && element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).display !== "inline").map(describe);
  return { clippedTexts, pageOverflow: document.documentElement.scrollWidth - innerWidth, smallTargets, overflowing };
});

async function checkLayout(page, name) {
  await check(`diseño: ${name}`, async () => {
    const { clippedTexts, pageOverflow, smallTargets, overflowing } = await inspectLayout(page);
    assert.ok(pageOverflow <= 0, `la página se sale ${pageOverflow}px`);
    assert.deepEqual(overflowing.slice(0, 4), [], "elementos fuera de la pantalla");
    assert.deepEqual(clippedTexts.slice(0, 4), [], "textos que se salen de su caja");
    assert.deepEqual(smallTargets.slice(0, 4), [], "botones muy chicos");
  });
}

async function tourDevice(browser, address, device) {
  console.log(`\n${device.name} (${device.viewport.width}x${device.viewport.height})`);
  const context = await browser.newContext({ viewport: device.viewport, locale: "es-CL", timezoneId: "America/Santiago", hasTouch: true, colorScheme: device.scheme ?? "light", acceptDownloads: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on("pageerror", (error) => problems.push(`${device.name}: error en la página: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error" && !/status of (4\d\d)|INTERNET_DISCONNECTED/.test(message.text())) problems.push(`${device.name}: consola: ${message.text()}`);
  });
  const sheet = page.locator("dialog[open]");
  const takeScreenshot = (name, fullPage = true) => page.screenshot({ path: path.join(screenshotsFolder, `${device.name}-${name}.png`), fullPage });
  const click = (name, scope = page) => scope.getByRole("button", { name, exact: true }).click();
  const waitForSheetToClose = () => sheet.waitFor({ state: "detached" }).catch(() => sheet.waitFor({ state: "hidden" }));
  const goTo = async (hash) => { await page.evaluate((newHash) => { location.hash = newHash; }, hash); await page.waitForTimeout(80); };
  const email = `${device.name}@correo.cl`;

  await page.goto(address);
  await check("el registro explica los errores", async () => {
    await click("Crear mi cuenta");
    await page.getByText("Usa al menos 8 caracteres.").waitFor();
  });
  await takeScreenshot("01-registro-errores");
  await check("crear cuenta", async () => {
    await page.getByLabel("Tu nombre").fill("Ana");
    await page.getByLabel("Correo").fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill("clave-segura-1");
    await click("Crear mi cuenta");
    await page.getByText("¿A quién vamos a cuidar?").waitFor();
  });
  await takeScreenshot("02-sin-perros");
  await checkLayout(page, "sin perros");

  await check("agregar un perro con foto", async () => {
    await click("Agregar mi perro");
    await page.locator("#field-photo").setInputFiles({ name: "luna.png", mimeType: "image/png", buffer: PHOTO });
    await sheet.getByAltText("Foto elegida").waitFor();
    await sheet.getByLabel("Nombre", { exact: false }).first().fill("Luna");
    await page.locator("#field-birthDate").fill("2022-03-10");
    await sheet.getByRole("radio", { name: "Hembra" }).click();
    await sheet.getByRole("radio", { name: "rojo" }).click();
    await page.locator("#field-allergies").fill("Pulgas");
    await takeScreenshot("03-formulario-perro", false);
    await checkLayout(page, "formulario de perro");
    await click("Guardar");
    await page.getByRole("heading", { name: "Luna", exact: true }).waitFor();
    await waitForSheetToClose();
    assert.match(await page.evaluate(() => location.hash), /^#perro-/);
  });

  await check("la foto se ve de verdad", async () => {
    const photoWidth = await page.locator(".pet-header img").evaluate((image) => image.decode().then(() => image.naturalWidth));
    assert.ok(photoWidth > 0);
  });

  const addRecord = async (typeName) => {
    await page.getByRole("button", { name: "Anotar", exact: true }).click();
    await sheet.getByRole("button", { name: typeName, exact: true }).click();
    await sheet.getByRole("heading", { name: `${typeName} de Luna` }).waitFor();
  };

  await check("anotar una visita", async () => {
    await page.getByRole("button", { name: "Anotar", exact: true }).click();
    await takeScreenshot("04-anotar", false);
    await checkLayout(page, "menú de anotar");
    await sheet.getByRole("button", { name: "Visita al veterinario" }).click();
    await click("Guardar");
    await sheet.getByText("Falta completar esto.").waitFor();
    await sheet.getByRole("button", { name: "Cojera" }).click();
    await page.locator("#field-diagnosis").fill("Torcedura leve");
    await click("Guardar");
    await waitForSheetToClose();
    await page.getByText("Torcedura leve").first().waitFor();
  });

  await check("anotar un examen con hora y un PDF", async () => {
    await addRecord("Examen");
    await page.locator("#field-examType").selectOption("Radiografía");
    await page.locator("#field-scheduledAt").fill(addDays(getToday(), 3));
    await page.locator("#field-attachments").setInputFiles({ name: "orden.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 prueba") });
    await sheet.getByText("orden.pdf").waitFor();
    await takeScreenshot("05-formulario-examen", false);
    await checkLayout(page, "formulario de examen");
    await click("Guardar");
    await waitForSheetToClose();
    await page.getByText("Con hora").first().waitFor();
  });

  await check("anotar vacuna con la próxima fecha en un toque", async () => {
    await addRecord("Vacuna");
    await sheet.getByRole("button", { name: "Antirrábica" }).click();
    await sheet.getByRole("button", { name: "En 1 año" }).click();
    await click("Guardar");
    await waitForSheetToClose();
  });

  await check("el peso acepta coma y rechaza letras", async () => {
    await addRecord("Peso y estatura");
    await page.locator("#field-weightKg").fill("mucho");
    await click("Guardar");
    await sheet.getByText("Escribe solo números.").waitFor();
    await page.locator("#field-weightKg").fill("8,35");
    await page.locator("#field-heightCm").fill("32");
    await click("Guardar");
    await waitForSheetToClose();
    await page.locator(".pet-numbers").getByText("8,35 kg").waitFor();
  });

  await check("cerrar con cambios avisa antes de perderlos", async () => {
    await addRecord("Observación");
    await page.locator("#field-title").fill("Algo raro");
    await click("Cerrar", sheet);
    await sheet.getByText("Hay cambios sin guardar.").waitFor();
    await click("Seguir escribiendo");
    assert.equal(await page.locator("#field-title").inputValue(), "Algo raro");
    await page.goBack();
    await sheet.getByText("Hay cambios sin guardar.").waitFor();
    await click("Salir sin guardar");
    await waitForSheetToClose();
  });

  await check("el botón atrás del teléfono cierra la ventana, no la página", async () => {
    const hashBefore = await page.evaluate(() => location.hash);
    await page.getByRole("button", { name: "Anotar", exact: true }).click();
    await sheet.waitFor();
    await page.goBack();
    await waitForSheetToClose();
    assert.equal(await page.evaluate(() => location.hash), hashBefore);
  });
  await check("recargar con una ventana abierta no rompe el botón atrás", async () => {
    await page.getByRole("button", { name: "Anotar", exact: true }).click();
    await page.reload();
    await page.getByRole("button", { name: "Anotar", exact: true }).click();
    await click("Cerrar", sheet);
    await waitForSheetToClose();
    await page.getByRole("heading", { name: "Luna", exact: true }).waitFor();
  });
  await takeScreenshot("06-ficha-luna");

  // El perro de ejemplo llena todas las secciones.
  await check("cargar datos de ejemplo", async () => {
    await page.evaluate(async () => {
      const send = (route, body) => fetch(`./api${route}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "AgendaDog" }, body: JSON.stringify(body) }).then((response) => response.json());
      window.sendToApi = send;
    });
    const { createExampleData } = await import("../shared/exampleData.js");
    const example = createExampleData(getToday());
    await page.evaluate(async ({ pet, records }) => {
      const savedPet = await window.sendToApi("/perros", pet);
      for (const [recordType, items] of Object.entries(records)) for (const item of items) await window.sendToApi(`/registros/${recordType}`, { ...item, petId: savedPet.id });
    }, example);
    await page.reload();
    await goTo("#inicio");
    await page.getByRole("link", { name: /^Dibujo de Toby Toby/ }).first().waitFor();
  });
  await takeScreenshot("07-inicio");
  await checkLayout(page, "inicio");

  await page.locator(".pet-link").filter({ hasText: "Toby" }).click();
  await page.getByRole("heading", { name: "Toby", exact: true }).waitFor();
  const petHash = await page.evaluate(() => location.hash);
  await takeScreenshot("08-ficha-toby");
  await checkLayout(page, "ficha del perro");
  const sections = ["historial", "resumen", "visitas", "examenes", "citas", "vacunas", "antiparasitarios", "remedios", "peso", "comida", "observaciones"];
  for (const section of sections) {
    await goTo(`${petHash}-${section}`);
    await page.locator("h1").waitFor();
    await takeScreenshot(`09-${section}`);
    await checkLayout(page, `sección ${section}`);
  }

  await check("buscar y filtrar en el historial", async () => {
    await goTo(`${petHash}-historial`);
    await page.getByLabel("Buscar").fill("displasia");
    assert.equal(await page.locator(".record").count(), 1);
    await page.getByLabel("Buscar").fill("");
    await page.locator(".filter-row").getByRole("button", { name: "Vacunas" }).click();
    assert.equal(await page.locator(".record").count(), 2);
  });

  await check("marcar una vacuna puesta la saca de los atrasos", async () => {
    await goTo("#inicio");
    await page.locator(".overdue .event-row").first().click();
    await click("Ya se lo di");
    await sheet.getByRole("heading", { name: "Antiparasitario de Toby" }).waitFor();
    assert.equal(await page.locator("#field-product").inputValue(), "Pastilla mensual");
    await click("Guardar");
    await waitForSheetToClose();
    await page.locator(".overdue").waitFor({ state: "detached" });
  });

  await goTo("#agenda");
  await page.getByRole("link", { name: "Conectar mi iPhone" }).waitFor();
  await takeScreenshot("10-agenda");
  await checkLayout(page, "agenda");
  await check("agenda: filtrar por día y descargar el calendario", async () => {
    await page.locator(".event-row").first().click();
    await takeScreenshot("11-evento", false);
    await checkLayout(page, "detalle de una cita");
    assert.match(await sheet.getByRole("link", { name: "Agregar a Google Calendar" }).getAttribute("href"), /^https:\/\/calendar\.google\.com\/.*dates=\d{8}/);
    await click("Cerrar", sheet);
    await waitForSheetToClose();
    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Descargar todas las fechas" }).click()]);
    const calendarText = await readFile(await download.path(), "utf8");
    assert.match(calendarText, /BEGIN:VCALENDAR[\s\S]*SUMMARY:Toby: Radiografía/);
    const feedUrl = await page.getByRole("link", { name: "Conectar mi iPhone" }).getAttribute("href");
    assert.match(await (await fetch(feedUrl.replace("webcal:", "http:"))).text(), /SUMMARY:Luna: Radiografía/);
  });

  await goTo("#cuenta");
  await takeScreenshot("12-cuenta");
  await checkLayout(page, "cuenta");
  await check("cambiar la contraseña y volver a entrar", async () => {
    await click("Cambiar contraseña");
    await sheet.getByLabel("Contraseña actual").fill("clave-segura-1");
    await sheet.getByLabel("Contraseña nueva").fill("clave-nueva-22");
    await sheet.locator("button[type=submit]").click();
    await waitForSheetToClose();
    await click("Cerrar sesión");
    await click("Iniciar sesión");
    await page.getByLabel("Correo").fill(email);
    await page.getByLabel("Contraseña", { exact: true }).fill("clave-segura-1");
    await click("Iniciar sesión");
    await page.getByText("El correo o la contraseña no coinciden.").waitFor();
    await takeScreenshot("13-entrar");
    await page.getByLabel("Contraseña", { exact: true }).fill("clave-nueva-22");
    await click("Iniciar sesión");
    await page.locator(".navigation").waitFor();
  });
  await check("borrar un registro y borrar un perro", async () => {
    await goTo(`${petHash}-observaciones`);
    await page.getByRole("button", { name: "Editar Cojea" }).click();
    await click("Borrar");
    await click("Borrar", sheet);
    await waitForSheetToClose();
    await page.getByText("Anota cualquier cosa rara").waitFor();
    await goTo(petHash);
    await click("Editar");
    await click("Borrar perro");
    await click("Borrar a Toby");
    await page.getByText("Ficha borrada").waitFor();
    await waitForSheetToClose();
    assert.equal(await page.locator(".pet-link").count(), 1);
  });
  await check("sin internet avisa y no pierde lo escrito", async () => {
    await addRecord("Observación");
    await page.locator("#field-title").fill("Sin señal");
    await context.setOffline(true);
    await click("Guardar");
    await sheet.getByText("No hay conexión.").waitFor();
    assert.equal(await page.locator("#field-title").inputValue(), "Sin señal");
    await context.setOffline(false);
    await click("Guardar");
    await waitForSheetToClose();
  });
  await check("borrar la cuenta", async () => {
    await goTo("#cuenta");
    await click("Borrar mi cuenta");
    await sheet.getByLabel("Tu contraseña").fill("clave-nueva-22");
    await sheet.locator("button[type=submit]").click();
    await page.getByRole("heading", { name: "Crea tu cuenta" }).waitFor();
    await waitForSheetToClose();
  });
  await context.close();
}

await mkdir(screenshotsFolder, { recursive: true });
const testServer = await startTestServer();
const browser = await chromium.launch();
const wantedDevice = process.argv[2];
for (const device of devices.filter(({ name }) => !wantedDevice || name === wantedDevice)) {
  await tourDevice(browser, testServer.address, device).catch((error) => problems.push(`${device.name}: el recorrido se cortó: ${error.message}`));
}
await browser.close();
await testServer.stop();

console.log(`\n${checkCount} revisiones, ${problems.length} problemas`);
problems.forEach((problem) => console.log(`- ${problem}`));
process.exitCode = problems.length ? 1 : 0;
