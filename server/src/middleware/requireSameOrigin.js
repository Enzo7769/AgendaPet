import { AppError } from "../errors/AppError.js";

const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Otra página no puede agregar esta cabecera sin permiso, así se evita que un sitio
// ajeno mande cambios usando la sesión abierta del usuario (CSRF).
export function requireSameOrigin(request, _response, next) {
  if (!READ_METHODS.has(request.method) && request.get("X-Requested-With") !== "AgendaDog") {
    throw new AppError(403, "La solicitud no viene desde AgendaDog.");
  }
  next();
}
