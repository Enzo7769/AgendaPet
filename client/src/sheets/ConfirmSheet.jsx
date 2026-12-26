import { createSignal, Show } from "solid-js";
import { SheetHeader } from "../components/SheetHeader.jsx";
import { requestCloseSheet } from "../state/sheets.js";

export function ConfirmSheet(props) {
  const [errorMessage, setErrorMessage] = createSignal(null);
  const [isWorking, setIsWorking] = createSignal(false);
  const [password, setPassword] = createSignal("");
  async function confirm(event) {
    event.preventDefault();
    setIsWorking(true);
    try {
      await props.onConfirm(password());
    } catch (error) {
      setErrorMessage(error.fieldErrors?.password ?? error.message);
      setIsWorking(false);
    }
  }
  return (
    <form onSubmit={confirm}>
      <SheetHeader title={props.title} />
      <p>{props.message}</p>
      <Show when={props.needsPassword}>
        <div class="field">
          <label for="confirm-password">Tu contraseña</label>
          <input id="confirm-password" type="password" autocomplete="current-password" required onInput={(event) => setPassword(event.currentTarget.value)} />
        </div>
      </Show>
      <Show when={errorMessage()}><p class="notice notice-alert" role="alert">{errorMessage()}</p></Show>
      <div class="form-actions">
        <button type="submit" class="button button-delete" disabled={isWorking()}>{isWorking() ? "Borrando" : props.confirmLabel}</button>
        <button type="button" class="button button-text" onClick={requestCloseSheet}>No borrar</button>
      </div>
    </form>
  );
}
