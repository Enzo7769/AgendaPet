import express, { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { handleMissingRoute } from "../middleware/handleErrors.js";
import { requireSameOrigin } from "../middleware/requireSameOrigin.js";
import { createRequireSession } from "../middleware/requireSession.js";

const FIFTEEN_MINUTES = 15 * 60_000;

// Solo cuentan los intentos fallidos: quien entra bien nunca queda bloqueado.
const createAttemptLimiter = (limit) => rateLimit({
  windowMs: FIFTEEN_MINUTES, limit, skipSuccessfulRequests: true,
  standardHeaders: "draft-8", legacyHeaders: false,
  message: { message: "Demasiados intentos. Espera 15 minutos y prueba de nuevo." },
});

export function createApiRouter({ environment, authService, authController, petController, recordController, fileController, calendarController }) {
  const router = Router();
  const limitAttempts = createAttemptLimiter(environment.maximumLoginAttempts);

  router.get("/salud", (_request, response) => response.json({ status: "ok" }));
  router.get("/calendario/:fileName", calendarController.getFeed);

  router.use((_request, response, next) => {
    response.set("Cache-Control", "no-store");
    next();
  });
  router.use(requireSameOrigin);
  router.use(express.json({ limit: "100kb" }));

  router.get("/sesion", authController.getSession);
  router.post("/registro", limitAttempts, authController.register);
  router.post("/sesion", limitAttempts, authController.login);
  router.delete("/sesion", authController.logout);

  router.use(createRequireSession(authService));

  router.put("/cuenta/clave", limitAttempts, authController.changePassword);
  router.delete("/cuenta", limitAttempts, authController.deleteAccount);
  router.get("/cuenta/calendario", authController.getCalendarLink);
  router.post("/cuenta/calendario", authController.renewCalendarLink);

  router.get("/todo", petController.getEverything);
  router.post("/perros", petController.create);
  router.put("/perros/:petId", petController.update);
  router.delete("/perros/:petId", petController.delete);

  router.post("/registros/:recordType", recordController.create);
  router.put("/registros/:recordType/:recordId", recordController.update);
  router.delete("/registros/:recordType/:recordId", recordController.delete);

  const readFileBody = express.raw({ type: () => true, limit: environment.maximumFileBytes });
  router.post("/archivos", readFileBody, fileController.upload);
  router.get("/archivos/:fileId", fileController.download);

  router.use(handleMissingRoute);
  return router;
}
