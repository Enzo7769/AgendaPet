// Ventana que sube desde abajo. Solo hay una abierta a la vez y se describe con datos
// simples ({ kind: "record", petId... }), lo que permite recuperarla si la página se recarga.
import { createSignal } from "solid-js";
import { gateway } from "./gateway.js";

const usesHistory = gateway.features.closeSheetsWithBackButton;
const [sheet, setSheet] = createSignal(null);
const [isAskingToDiscard, setIsAskingToDiscard] = createSignal(false);
let draft = null;
let hasChanges = false;
let finishClosing = null;

export { isAskingToDiscard, setIsAskingToDiscard, sheet };

export function openSheet(description) {
  draft = null;
  hasChanges = false;
  setIsAskingToDiscard(false);
  if (usesHistory && !history.state?.isSheet) history.pushState({ isSheet: true }, "");
  setSheet(description);
}

export function keepDraft(values) {
  draft = values;
  hasChanges = true;
}

// Cierra y espera a que el historial del navegador vuelva atrás, para poder navegar después.
export function closeSheet() {
  hasChanges = false;
  draft = null;
  setSheet(null);
  if (!usesHistory || !history.state?.isSheet) return Promise.resolve();
  return new Promise((resolve) => {
    finishClosing = resolve;
    history.back();
  });
}

export function requestCloseSheet() {
  if (hasChanges) setIsAskingToDiscard(true);
  else closeSheet();
}

if (usesHistory) {
  // Si se recargó la página con una ventana abierta, esa marca vieja ya no vale.
  if (history.state?.isSheet) history.replaceState(null, "");
  window.addEventListener("popstate", () => {
    if (finishClosing) {
      finishClosing();
      finishClosing = null;
    } else if (sheet()) {
      if (hasChanges) {
        history.pushState({ isSheet: true }, "");
        setIsAskingToDiscard(true);
      } else setSheet(null);
    }
  });
}

// Si se publica una versión nueva mientras alguien escribe, no pierde lo escrito.
export function keepSheetBetweenVersions() {
  const hotReload = window.claude?.hot;
  // eslint-disable-next-line solid/reactivity -- Claude la llama justo antes de recargar
  hotReload?.snapshot?.(() => (sheet() ? { sheet: sheet(), draft } : {}));
  const restore = (saved) => {
    if (!saved?.sheet) return;
    openSheet({ ...saved.sheet, ...(saved.draft && { initialValues: saved.draft }) });
    if (saved.draft) keepDraft(saved.draft);
  };
  if (hotReload?.ready) hotReload.ready(restore);
}
