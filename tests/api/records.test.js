import assert from "node:assert/strict";
import { readdir } from "node:fs/promises";
import { after, before, test } from "node:test";
import { recordDefinitions } from "../../shared/definitions.js";
import { addDays, getToday } from "../../shared/dates.js";
import { createExampleData } from "../../shared/exampleData.js";
import { startTestServer } from "./startTestServer.js";

const PNG_CONTENT = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==", "base64");
const today = getToday();

let testServer;
let owner;
let pet;

before(async () => {
  testServer = await startTestServer();
  owner = testServer.createClient();
  await owner.register("Duena");
  pet = (await owner.send("POST", "/perros", { name: "Toby", birthDate: "2020-05-10", collarColor: "azul" })).body;
});
after(() => testServer.stop());

const uploadFile = async (client, content = PNG_CONTENT, name = "radiografía ñ.png") =>
  client.send("POST", "/archivos", content, { "X-File-Name": encodeURIComponent(name) });

test("sin sesión no se ve nada", async () => {
  assert.equal((await testServer.createClient().send("GET", "/todo")).status, 401);
});

test("cada tipo de registro se crea, se edita, se lee y se borra", async () => {
  const example = createExampleData(today);
  for (const { type, titleField } of recordDefinitions) {
    const sample = example.records[type][0];
    const created = await owner.send("POST", `/registros/${type}`, { ...sample, petId: pet.id });
    assert.equal(created.status, 201, `${type}: ${JSON.stringify(created.body)}`);
    assert.equal(created.body[titleField], sample[titleField]);
    const updated = await owner.send("PUT", `/registros/${type}/${created.body.id}`, { ...created.body, notes: "editado", detail: "editado" });
    assert.equal(updated.status, 200, type);
    const everything = (await owner.send("GET", "/todo")).body.records[type];
    assert.deepEqual(everything.find((record) => record.id === created.body.id), updated.body);
    assert.equal((await owner.send("DELETE", `/registros/${type}/${created.body.id}`)).status, 204);
    assert.equal((await owner.send("DELETE", `/registros/${type}/${created.body.id}`)).status, 404);
  }
});

test("se rechazan fechas imposibles, futuras y al revés", async () => {
  const send = (type, values) => owner.send("POST", `/registros/${type}`, { petId: pet.id, ...values });
  assert.ok((await send("visits", { date: "2026-02-30", reason: "Control" })).body.fieldErrors.date);
  assert.ok((await send("visits", { date: addDays(today, 5), reason: "Control" })).body.fieldErrors.date);
  assert.ok((await send("vaccines", { date: today, nextDate: addDays(today, -1), vaccineName: "Óctuple" })).body.fieldErrors.nextDate);
  assert.ok((await send("measurements", { date: today })).body.fieldErrors.weightKg);
  assert.ok((await send("measurements", { date: today, weightKg: "doce" })).body.fieldErrors.weightKg);
});

test("el peso acepta coma decimal", async () => {
  const { body } = await owner.send("POST", "/registros/measurements", { petId: pet.id, date: today, weightKg: "12,45" });
  assert.equal(body.weightKg, 12.45);
});

test("nadie ve ni toca los datos de otro usuario", async () => {
  const stranger = testServer.createClient();
  await stranger.register("Extrano");
  const visit = (await owner.send("POST", "/registros/visits", { petId: pet.id, date: today, reason: "Control" })).body;
  const file = (await uploadFile(owner)).body;

  assert.equal((await stranger.send("PUT", `/perros/${pet.id}`, { name: "Robado" })).status, 404);
  assert.equal((await stranger.send("DELETE", `/perros/${pet.id}`)).status, 404);
  assert.equal((await stranger.send("POST", "/registros/visits", { petId: pet.id, date: today, reason: "x" })).status, 404);
  assert.equal((await stranger.send("PUT", `/registros/visits/${visit.id}`, { date: today, reason: "x" })).status, 404);
  assert.equal((await stranger.send("DELETE", `/registros/visits/${visit.id}`)).status, 404);
  assert.equal((await stranger.send("GET", `/archivos/${file.id}`)).status, 404);
  assert.deepEqual((await stranger.send("GET", "/todo")).body.pets, []);

  // Tampoco sirve "adjuntar" el archivo ajeno y borrar el registro para eliminarlo.
  const strangerPet = (await stranger.send("POST", "/perros", { name: "Rex", photoFileId: file.id })).body;
  await stranger.send("DELETE", `/perros/${strangerPet.id}`);
  assert.equal((await owner.send("GET", `/archivos/${file.id}`)).status, 200);
});

test("solo se aceptan fotos y PDF reales", async () => {
  assert.equal((await uploadFile(owner, Buffer.from("<script>alert(1)</script>"), "foto.png")).status, 415);
  assert.equal((await uploadFile(owner, Buffer.alloc(10 * 1024 * 1024 + 1), "grande.png")).status, 413);
  const uploaded = await uploadFile(owner);
  assert.equal(uploaded.body.name, "radiografía ñ.png");
  const downloaded = await owner.send("GET", `/archivos/${uploaded.body.id}`);
  assert.equal(downloaded.headers.get("content-type"), "image/png");
  assert.equal(downloaded.headers.get("x-content-type-options"), "nosniff");
});

test("los archivos se borran del disco junto con su registro", async () => {
  const [first, second] = [(await uploadFile(owner)).body, (await uploadFile(owner)).body];
  const exam = (await owner.send("POST", "/registros/exams", { petId: pet.id, examType: "Radiografía", requestedDate: today, attachments: [first, second] })).body;
  await owner.send("PUT", `/registros/exams/${exam.id}`, { ...exam, attachments: [second] });
  let storedFiles = await readdir(testServer.uploadsFolder);
  assert.ok(!storedFiles.includes(first.id) && storedFiles.includes(second.id));
  await owner.send("DELETE", `/registros/exams/${exam.id}`);
  storedFiles = await readdir(testServer.uploadsFolder);
  assert.ok(!storedFiles.includes(second.id));
});

test("el calendario se publica con enlace secreto y se puede renovar", async () => {
  await owner.send("POST", "/registros/exams", { petId: pet.id, examType: "Radiografía", requestedDate: today, scheduledAt: "2027-07-15T10:30", place: "Clínica, Ñuñoa" });
  const { url } = (await owner.send("GET", "/cuenta/calendario")).body;
  const feed = await fetch(url);
  assert.match(feed.headers.get("content-type"), /text\/calendar/);
  const text = await feed.text();
  assert.match(text, /SUMMARY:Toby: Radiografía/);
  assert.match(text, /DTSTART:20270715T143000Z/); // 10:30 en Santiago, horario de invierno
  assert.match(text, /LOCATION:Clínica\\, Ñuñoa/);

  const renewed = (await owner.send("POST", "/cuenta/calendario")).body.url;
  assert.equal((await fetch(url)).status, 404);
  assert.equal((await fetch(renewed)).status, 200);
});

test("borrar un perro borra todo lo suyo", async () => {
  const client = testServer.createClient();
  await client.register("Hector");
  const dog = (await client.send("POST", "/perros", { name: "Kira", photoFileId: (await uploadFile(client)).body.id })).body;
  await client.send("POST", "/registros/visits", { petId: dog.id, date: today, reason: "Control" });
  assert.equal((await client.send("DELETE", `/perros/${dog.id}`)).status, 204);
  const { pets, records } = (await client.send("GET", "/todo")).body;
  assert.deepEqual([pets, records.visits], [[], []]);
  assert.equal((await client.send("GET", `/archivos/${dog.photoFileId}`)).status, 404);
});
