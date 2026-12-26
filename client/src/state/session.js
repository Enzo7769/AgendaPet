import { createSignal } from "solid-js";
import { gateway } from "./gateway.js";
import { closePetStore, openPetStore } from "./petStore.js";

const [session, setSession] = createSignal({ status: "loading", user: null, notice: null });
export { session };

export async function startSession() {
  setSession({ status: "loading", user: null, notice: null });
  try {
    const { user, notice } = await gateway.getSession();
    setSession({ status: user ? "ready" : "signedOut", user, notice });
    if (user) await openPetStore();
  } catch (error) {
    setSession({ status: "failed", user: null, notice: error.message });
  }
}

async function enter(request) {
  const { user } = await request;
  setSession({ status: "ready", user, notice: null });
  await openPetStore();
}

export const register = (account) => enter(gateway.register(account));
export const login = (credentials) => enter(gateway.login(credentials));

export function leaveSession() {
  closePetStore();
  setSession({ status: "signedOut", user: null, notice: null });
}

export async function logout() {
  await gateway.logout();
  leaveSession();
}

export async function deleteAccount(password) {
  await gateway.deleteAccount(password);
  leaveSession();
}
