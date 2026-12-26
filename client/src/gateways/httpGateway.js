// Conecta la página con el servidor de AgendaDog.
import { downloadInBrowser } from "../lib/downloads.js";
import { GatewayError } from "./gatewayError.js";

const API_ADDRESS = "./api";

async function send(method, route, { body, headers } = {}) {
  const isFile = body instanceof Blob;
  let response;
  try {
    response = await fetch(`${API_ADDRESS}${route}`, {
      method,
      headers: {
        "X-Requested-With": "AgendaDog",
        ...(body && { "Content-Type": isFile ? "application/octet-stream" : "application/json" }),
        ...headers,
      },
      body: body && !isFile ? JSON.stringify(body) : body,
    });
  } catch {
    throw new GatewayError("No hay conexión. Revisa tu internet y prueba de nuevo.");
  }
  if (response.status === 204) return null;
  const answer = await response.json().catch(() => null);
  if (!response.ok) {
    throw new GatewayError(answer?.message ?? "El servidor no respondió bien. Prueba de nuevo.", { status: response.status, fieldErrors: answer?.fieldErrors });
  }
  return answer;
}

const getTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

export function createGateway() {
  return {
    features: { accounts: true, passwordRecovery: false, subscription: true, printing: true, closeSheetsWithBackButton: true },

    async getSession() {
      const { user } = await send("GET", "/sesion");
      return { user, notice: null };
    },
    register: (account) => send("POST", "/registro", { body: { ...account, timeZone: getTimeZone() } }),
    login: (credentials) => send("POST", "/sesion", { body: { ...credentials, timeZone: getTimeZone() } }),
    logout: () => send("DELETE", "/sesion"),
    changePassword: (passwords) => send("PUT", "/cuenta/clave", { body: passwords }),
    deleteAccount: (password) => send("DELETE", "/cuenta", { body: { password } }),

    // Entrega todo de una vez, y de nuevo al volver a la página (por si se cambió algo en otro dispositivo).
    async openData(onData) {
      const refresh = async () => onData(await send("GET", "/todo"));
      await refresh();
      const refreshWhenVisible = () => {
        if (document.visibilityState === "visible") refresh().catch(() => {});
      };
      document.addEventListener("visibilitychange", refreshWhenVisible);
      return () => document.removeEventListener("visibilitychange", refreshWhenVisible);
    },

    savePet: (pet) => (pet.id ? send("PUT", `/perros/${pet.id}`, { body: pet }) : send("POST", "/perros", { body: pet })),
    deletePet: (pet) => send("DELETE", `/perros/${pet.id}`),
    saveRecord: (recordType, record) => (record.id
      ? send("PUT", `/registros/${recordType}/${record.id}`, { body: record })
      : send("POST", `/registros/${recordType}`, { body: record })),
    deleteRecord: (recordType, record) => send("DELETE", `/registros/${recordType}/${record.id}`),

    uploadFile: (blob, name) => send("POST", "/archivos", { body: blob, headers: { "X-File-Name": encodeURIComponent(name) } }),
    getFileUrl: (fileId) => `${API_ADDRESS}/archivos/${fileId}`,

    getCalendarUrl: async () => (await send("GET", "/cuenta/calendario")).url,
    renewCalendarUrl: async () => (await send("POST", "/cuenta/calendario")).url,

    downloadFile: async (blob, filename) => downloadInBrowser(blob, filename),
  };
}
