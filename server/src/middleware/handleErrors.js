import { AppError } from "../errors/AppError.js";

const knownErrors = {
  "entity.too.large": [413, "El archivo es muy pesado. El máximo es 10 MB."],
  "entity.parse.failed": [400, "Los datos llegaron incompletos. Prueba de nuevo."],
};

export function handleMissingRoute() {
  throw AppError.notFound("Esa dirección no existe.");
}

export function handleErrors(error, request, response, next) {
  if (response.headersSent) return next(error);
  if (error instanceof AppError) {
    return response.status(error.status).json({ message: error.message, fieldErrors: error.fieldErrors });
  }
  if (knownErrors[error.type]) {
    const [status, message] = knownErrors[error.type];
    return response.status(status).json({ message });
  }
  console.error(`[${request.method} ${request.path}]`, error);
  return response.status(500).json({ message: "Algo falló de nuestro lado. Prueba de nuevo en un momento." });
}
