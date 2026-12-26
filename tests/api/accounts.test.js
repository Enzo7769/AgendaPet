import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { startTestServer } from "./startTestServer.js";

let testServer;
before(async () => { testServer = await startTestServer(); });
after(() => testServer.stop());

test("registrarse abre la sesión y nunca devuelve la clave", async () => {
  const client = testServer.createClient();
  const registration = await client.register("Ana");
  assert.equal(registration.status, 201);
  assert.deepEqual(Object.keys(registration.body.user).sort(), ["email", "id", "name"]);
  assert.match(registration.headers.get("set-cookie"), /HttpOnly; SameSite=Lax/);
  assert.equal((await client.send("GET", "/sesion")).body.user.email, "ana@correo.cl");
});

test("no se puede repetir el correo, aunque cambien las mayúsculas", async () => {
  await testServer.createClient().register("Beto");
  const repeated = await testServer.createClient().send("POST", "/registro", { name: "Otro", email: " BETO@Correo.cl ", password: "clave-segura-1" });
  assert.equal(repeated.status, 422);
  assert.ok(repeated.body.fieldErrors.email);
});

test("el registro explica cada dato malo", async () => {
  const { status, body } = await testServer.createClient().send("POST", "/registro", { name: " ", email: "sin-arroba", password: "corta" });
  assert.equal(status, 422);
  assert.deepEqual(Object.keys(body.fieldErrors).sort(), ["email", "name", "password"]);
});

test("cuerpos raros no botan el servidor", async () => {
  const client = testServer.createClient();
  assert.equal((await client.send("POST", "/registro")).status, 422);
  assert.equal((await client.send("POST", "/sesion", { email: { $gt: "" }, password: ["lista"] })).status, 401);
  assert.equal((await client.send("POST", "/sesion", [1, 2])).status, 401);
  assert.equal((await client.send("POST", "/registro", { name: 5, email: 7, password: 9 })).status, 422);
});

test("la clave mala y el correo inexistente responden igual", async () => {
  await testServer.createClient().register("Carla");
  const client = testServer.createClient();
  const wrongPassword = await client.send("POST", "/sesion", { email: "carla@correo.cl", password: "otra-clave-9" });
  const unknownEmail = await client.send("POST", "/sesion", { email: "nadie@correo.cl", password: "otra-clave-9" });
  assert.equal(wrongPassword.status, 401);
  assert.deepEqual(wrongPassword.body, unknownEmail.body);
});

test("cerrar sesión la invalida también en el servidor", async () => {
  const client = testServer.createClient();
  await client.register("Diego");
  const stolenCookie = client.cookie;
  await client.send("DELETE", "/sesion");
  client.cookie = stolenCookie;
  assert.equal((await client.send("GET", "/todo")).status, 401);
});

test("cambiar la clave cierra los otros dispositivos", async () => {
  const phone = testServer.createClient();
  await phone.register("Elisa");
  const computer = testServer.createClient();
  await computer.send("POST", "/sesion", { email: "elisa@correo.cl", password: "clave-segura-1" });
  assert.equal((await phone.send("PUT", "/cuenta/clave", { currentPassword: "mala", newPassword: "clave-nueva-22" })).status, 422);
  assert.equal((await phone.send("PUT", "/cuenta/clave", { currentPassword: "clave-segura-1", newPassword: "clave-nueva-22" })).status, 204);
  assert.equal((await phone.send("GET", "/todo")).status, 200);
  assert.equal((await computer.send("GET", "/todo")).status, 401);
});

test("otra página no puede mandar cambios con la sesión del usuario", async () => {
  const client = testServer.createClient();
  await client.register("Fabian");
  const forged = await client.send("POST", "/perros", { name: "Intruso" }, { "X-Requested-With": "" });
  assert.equal(forged.status, 403);
});

test("los intentos de clave se bloquean", async () => {
  const strictServer = await startTestServer({ MAX_LOGIN_ATTEMPTS: "3" });
  const client = strictServer.createClient();
  const attempt = () => client.send("POST", "/sesion", { email: "x@correo.cl", password: "no-es-la-clave" });
  const statuses = [];
  for (let count = 0; count < 4; count += 1) statuses.push((await attempt()).status);
  await strictServer.stop();
  assert.deepEqual(statuses, [401, 401, 401, 429]);
});

test("borrar la cuenta exige la clave y elimina todo", async () => {
  const client = testServer.createClient();
  await client.register("Gina");
  await client.send("POST", "/perros", { name: "Luna" });
  assert.equal((await client.send("DELETE", "/cuenta", { password: "mala" })).status, 422);
  assert.equal((await client.send("DELETE", "/cuenta", { password: "clave-segura-1" })).status, 204);
  assert.equal((await client.send("POST", "/sesion", { email: "gina@correo.cl", password: "clave-segura-1" })).status, 401);
  await client.register("Gina");
  assert.deepEqual((await client.send("GET", "/todo")).body.pets, []);
});
