import { clearSessionCookie, readSessionToken, writeSessionCookie } from "./sessionCookie.js";

export class AuthController {
  constructor({ authService, publicUrl }) {
    this.authService = authService;
    this.publicUrl = publicUrl;
  }

  getCalendarUrl(request, calendarToken) {
    const origin = this.publicUrl ?? `${request.protocol}://${request.get("host")}`;
    return `${origin}/api/calendario/${calendarToken}.ics`;
  }

  register = async (request, response) => {
    const session = await this.authService.register(request.body);
    writeSessionCookie(request, response, session);
    response.status(201).json({ user: session.user });
  };

  login = async (request, response) => {
    const session = await this.authService.login(request.body);
    writeSessionCookie(request, response, session);
    response.json({ user: session.user });
  };

  logout = (request, response) => {
    this.authService.logout(readSessionToken(request));
    clearSessionCookie(request, response);
    response.status(204).end();
  };

  getSession = (request, response) => {
    const user = this.authService.findUserByToken(readSessionToken(request));
    response.json({ user: user ? this.authService.describeUser(user) : null });
  };

  changePassword = async (request, response) => {
    const session = await this.authService.changePassword(request.user, request.body);
    writeSessionCookie(request, response, session);
    response.status(204).end();
  };

  deleteAccount = async (request, response) => {
    await this.authService.deleteAccount(request.user, request.body);
    clearSessionCookie(request, response);
    response.status(204).end();
  };

  getCalendarLink = (request, response) => {
    response.json({ url: this.getCalendarUrl(request, request.user.calendarToken) });
  };

  renewCalendarLink = (request, response) => {
    response.json({ url: this.getCalendarUrl(request, this.authService.renewCalendarToken(request.user)) });
  };
}
