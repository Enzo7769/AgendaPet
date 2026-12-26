import { createEffect, Match, on, Show, Switch } from "solid-js";
import { closeSheet, isAskingToDiscard, requestCloseSheet, setIsAskingToDiscard, sheet } from "../state/sheets.js";
import { AddSheet } from "../sheets/AddSheet.jsx";
import { ConfirmSheet } from "../sheets/ConfirmSheet.jsx";
import { EventSheet } from "../sheets/EventSheet.jsx";
import { PasswordSheet } from "../sheets/PasswordSheet.jsx";
import { PetSheet } from "../sheets/PetSheet.jsx";
import { RecordSheet } from "../sheets/RecordSheet.jsx";

export function SheetHost() {
  let dialog;
  createEffect(on(sheet, (currentSheet) => {
    if (currentSheet && !dialog.open) dialog.showModal();
    if (!currentSheet && dialog.open) dialog.close();
    if (currentSheet) dialog.scrollTop = 0;
  }));
  const cancelWithEscape = (event) => {
    event.preventDefault();
    requestCloseSheet();
  };
  return (
    <dialog ref={dialog} class="sheet" aria-labelledby="sheet-title" onCancel={cancelWithEscape} onClick={(event) => event.target === dialog && requestCloseSheet()}>
      <Show when={sheet()} keyed>
        {(currentSheet) => (
          <div class="sheet-content">
            <Switch>
              <Match when={currentSheet.kind === "add"}><AddSheet {...currentSheet} /></Match>
              <Match when={currentSheet.kind === "record"}><RecordSheet {...currentSheet} /></Match>
              <Match when={currentSheet.kind === "pet"}><PetSheet {...currentSheet} /></Match>
              <Match when={currentSheet.kind === "event"}><EventSheet {...currentSheet} /></Match>
              <Match when={currentSheet.kind === "confirm"}><ConfirmSheet {...currentSheet} /></Match>
              <Match when={currentSheet.kind === "password"}><PasswordSheet /></Match>
            </Switch>
          </div>
        )}
      </Show>
      <Show when={isAskingToDiscard()}>
        <div class="discard" role="alertdialog" aria-label="Cambios sin guardar">
          <p>Hay cambios sin guardar.</p>
          <button type="button" class="button button-main" onClick={() => setIsAskingToDiscard(false)}>Seguir escribiendo</button>
          <button type="button" class="button button-text button-danger" onClick={() => { setIsAskingToDiscard(false); closeSheet(); }}>Salir sin guardar</button>
        </div>
      </Show>
    </dialog>
  );
}
