// Error esperado: su mensaje sí se puede mostrar al usuario.
export class AppError extends Error {
  constructor(status, message, fieldErrors) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.fieldErrors = fieldErrors;
  }

  static invalid(fieldErrors, message = "Revisa los datos marcados.") {
    return new AppError(422, message, fieldErrors);
  }

  static notFound(message = "No encontramos lo que buscas.") {
    return new AppError(404, message);
  }

  static unauthorized(message = "Inicia sesión para continuar.") {
    return new AppError(401, message);
  }
}
