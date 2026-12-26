import { createHash, randomBytes } from "node:crypto";
import {
  findPasswordError, MAXIMUM_PASSWORD_LENGTH, normalizeEmail, REPEATED_EMAIL_MESSAGE, validateAccount, WRONG_LOGIN_MESSAGE, WRONG_PASSWORD_MESSAGE,
} from "../../../shared/accountRules.js";
import { createIdentifier } from "../../../shared/identifiers.js";
import { AppError } from "../errors/AppError.js";

const DEFAULT_TIME_ZONE = "America/Santiago";
const MILLISECONDS_PER_DAY = 86_400_000;

const createToken = () => randomBytes(32).toString("base64url");
const hashToken = (token) => createHash("sha256").update(token).digest("hex");

function readTimeZone(timeZone) {
  if (typeof timeZone !== "string") return DEFAULT_TIME_ZONE;
  try {
    return new Intl.DateTimeFormat("en-US", { timeZone }).resolvedOptions().timeZone;
  } catch {
    return DEFAULT_TIME_ZONE;
  }
}

export class AuthService {
  constructor({ userRepository, sessionRepository, passwordHasher, fileService, sessionDays }) {
    this.userRepository = userRepository;
    this.sessionRepository = sessionRepository;
    this.passwordHasher = passwordHasher;
    this.fileService = fileService;
    this.sessionDays = sessionDays;
    // Se compara contra este resumen cuando el correo no existe, para que ambos casos tarden lo mismo.
    this.decoyHashPromise = passwordHasher.hash(createToken());
  }

  describeUser(user) {
    return { id: user.id, name: user.name, email: user.email };
  }

  async register({ name, email, password, timeZone } = {}) {
    const { values, errors, isValid } = validateAccount({ name, email, password });
    if (!isValid) throw AppError.invalid(errors);
    this.assertEmailIsFree(values.email);

    const passwordHash = await this.passwordHasher.hash(password);
    this.assertEmailIsFree(values.email); // pudo registrarse mientras se calculaba el resumen
    const user = {
      id: createIdentifier(), name: values.name, email: values.email, passwordHash,
      timeZone: readTimeZone(timeZone), calendarToken: createToken(), createdAt: new Date().toISOString(),
    };
    this.userRepository.create(user);
    return this.openSession(user);
  }

  assertEmailIsFree(email) {
    if (this.userRepository.findByEmail(email)) throw AppError.invalid({ email: REPEATED_EMAIL_MESSAGE });
  }

  async login({ email, password, timeZone } = {}) {
    const user = this.userRepository.findByEmail(normalizeEmail(email));
    const passwordText = typeof password === "string" ? password.slice(0, MAXIMUM_PASSWORD_LENGTH + 1) : "";
    const isCorrect = await this.passwordHasher.verify(passwordText, user?.passwordHash ?? (await this.decoyHashPromise));
    if (!user || !isCorrect) throw AppError.unauthorized(WRONG_LOGIN_MESSAGE);
    if (timeZone) this.userRepository.updateTimeZone(user.id, readTimeZone(timeZone));
    return this.openSession(user);
  }

  openSession(user) {
    this.sessionRepository.deleteExpired();
    const token = createToken();
    const expiresAt = new Date(Date.now() + this.sessionDays * MILLISECONDS_PER_DAY);
    this.sessionRepository.create(hashToken(token), user.id, expiresAt.toISOString());
    return { token, expiresAt, user: this.describeUser(user) };
  }

  findUserByToken(token) {
    const session = token ? this.sessionRepository.findActive(hashToken(token)) : null;
    return session ? this.userRepository.findById(session.userId) : null;
  }

  logout(token) {
    if (token) this.sessionRepository.delete(hashToken(token));
  }

  async changePassword(user, { currentPassword, newPassword } = {}) {
    await this.assertPassword(user, currentPassword, "currentPassword");
    const passwordError = findPasswordError(newPassword);
    if (passwordError) throw AppError.invalid({ newPassword: passwordError });
    await this.setPassword(user, newPassword);
    return this.openSession(user);
  }

  // Cambiar la clave cierra la sesión en todos los demás dispositivos.
  async setPassword(user, newPassword) {
    this.userRepository.updatePassword(user.id, await this.passwordHasher.hash(newPassword));
    this.sessionRepository.deleteByUser(user.id);
  }

  async assertPassword(user, password, fieldName) {
    const isCorrect = typeof password === "string" && (await this.passwordHasher.verify(password.slice(0, MAXIMUM_PASSWORD_LENGTH + 1), user.passwordHash));
    if (!isCorrect) throw AppError.invalid({ [fieldName]: WRONG_PASSWORD_MESSAGE });
  }

  async deleteAccount(user, { password } = {}) {
    await this.assertPassword(user, password, "password");
    await this.fileService.deleteAll(user.id);
    this.userRepository.delete(user.id);
  }

  renewCalendarToken(user) {
    const calendarToken = createToken();
    this.userRepository.updateCalendarToken(user.id, calendarToken);
    return calendarToken;
  }
}
