// Error con un mensaje que se le puede mostrar al usuario tal cual.
export class GatewayError extends Error {
  constructor(message, { status, fieldErrors } = {}) {
    super(message);
    this.name = "GatewayError";
    this.status = status;
    this.fieldErrors = fieldErrors ?? {};
  }
}
