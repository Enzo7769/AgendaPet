const COOKIE_NAME = "agendadog_session";

export function readSessionToken(request) {
  const cookies = (request.headers.cookie ?? "").split(";").map((cookie) => cookie.trim().split("="));
  return cookies.find(([name]) => name === COOKIE_NAME)?.[1] ?? null;
}

const getCookieOptions = (request) => ({ httpOnly: true, sameSite: "lax", secure: request.secure, path: "/" });

export function writeSessionCookie(request, response, { token, expiresAt }) {
  response.cookie(COOKIE_NAME, token, { ...getCookieOptions(request), expires: expiresAt });
}

export function clearSessionCookie(request, response) {
  response.clearCookie(COOKIE_NAME, getCookieOptions(request));
}
