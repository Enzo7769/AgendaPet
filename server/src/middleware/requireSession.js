import { readSessionToken } from "../controllers/sessionCookie.js";
import { AppError } from "../errors/AppError.js";

export const createRequireSession = (authService) => (request, _response, next) => {
  const user = authService.findUserByToken(readSessionToken(request));
  if (!user) throw AppError.unauthorized();
  request.user = user;
  next();
};
