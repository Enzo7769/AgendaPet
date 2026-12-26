import { createSignal } from "solid-js";

const VISIBLE_MILLISECONDS = 3500;
const [toast, setToast] = createSignal(null);
let hideTimer;

export { toast };

export function showToast(message, tone = "good") {
  clearTimeout(hideTimer);
  setToast({ message, tone });
  hideTimer = setTimeout(() => setToast(null), VISIBLE_MILLISECONDS);
}

export const showError = (error) => showToast(error?.message ?? "Algo falló. Prueba de nuevo.", "alert");
