import { existsSync } from "node:fs";
import path from "node:path";
import express from "express";
import helmet from "helmet";
import { handleErrors } from "./middleware/handleErrors.js";
import { createApiRouter } from "./routes/createApiRouter.js";

const securityHeaders = helmet({
  contentSecurityPolicy: {
    useDefaults: false,
    directives: {
      defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"], fontSrc: ["'self'", "data:"], connectSrc: ["'self'"],
      objectSrc: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"],
    },
  },
  // El HTTPS lo pone el proxy; forzarlo aquí rompería el uso en la red de la casa.
  strictTransportSecurity: false,
  crossOriginOpenerPolicy: false,
  originAgentCluster: false,
});

export function createApp(container) {
  const { clientFolder, trustedProxies } = container.environment;
  const app = express();
  app.set("trust proxy", trustedProxies);
  app.use(securityHeaders);
  app.use("/api", createApiRouter(container));

  if (existsSync(clientFolder)) {
    app.use("/assets", express.static(path.join(clientFolder, "assets"), { immutable: true, maxAge: "1y", fallthrough: false }));
    app.use(express.static(clientFolder));
  } else {
    app.get("/", (_request, response) => response.type("text").send("Falta construir la página. Ejecuta: npm run build"));
  }

  app.use(handleErrors);
  return app;
}
