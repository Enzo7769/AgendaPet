import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createApp } from "../../server/src/app.js";
import { readEnvironment } from "../../server/src/config/environment.js";
import { createContainer } from "../../server/src/container.js";

// Levanta un servidor real con una base de datos vacía y desechable.
export async function startTestServer(variables = {}) {
  const dataFolder = await mkdtemp(path.join(tmpdir(), "agendadog-"));
  const container = createContainer(readEnvironment({ DATA_FOLDER: dataFolder, MAX_LOGIN_ATTEMPTS: "100", ...variables }));
  const server = await new Promise((resolve) => {
    const startedServer = createApp(container).listen(0, () => resolve(startedServer));
  });
  const address = `http://127.0.0.1:${server.address().port}`;

  return {
    address,
    uploadsFolder: container.environment.uploadsFolder,
    createClient: () => new TestClient(address),
    async stop() {
      server.closeAllConnections();
      await new Promise((resolve) => server.close(resolve));
      container.database.close();
      await rm(dataFolder, { recursive: true, force: true });
    },
  };
}

class TestClient {
  constructor(address) {
    this.address = address;
    this.cookie = "";
  }

  async send(method, route, body, headers = {}) {
    const isBinary = Buffer.isBuffer(body);
    const response = await fetch(`${this.address}/api${route}`, {
      method,
      headers: {
        "X-Requested-With": "AgendaDog", Cookie: this.cookie,
        ...(body && { "Content-Type": isBinary ? "application/octet-stream" : "application/json" }), ...headers,
      },
      body: body && !isBinary ? JSON.stringify(body) : body,
    });
    const newCookie = response.headers.get("set-cookie");
    if (newCookie) this.cookie = newCookie.split(";")[0];
    const text = await response.text();
    const isJson = response.headers.get("content-type")?.includes("json");
    return { status: response.status, headers: response.headers, body: isJson ? JSON.parse(text) : text };
  }

  async register(name) {
    const email = `${name.toLowerCase()}@correo.cl`;
    return this.send("POST", "/registro", { name, email, password: "clave-segura-1", timeZone: "America/Santiago" });
  }
}
