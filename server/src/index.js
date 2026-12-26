import { createApp } from "./app.js";
import { readEnvironment } from "./config/environment.js";
import { createContainer } from "./container.js";

const environment = readEnvironment();
const container = createContainer(environment);
const server = createApp(container).listen(environment.port, () => {
  console.log(`AgendaDog está funcionando en http://localhost:${environment.port}`);
});

function shutDown() {
  server.close(() => {
    container.database.close();
    process.exit(0);
  });
  server.closeIdleConnections();
}

process.on("SIGINT", shutDown);
process.on("SIGTERM", shutDown);
