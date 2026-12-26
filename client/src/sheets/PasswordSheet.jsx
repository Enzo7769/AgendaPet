import { createSignal, Show } from "solid-js";
import { SheetHeader } from "../components/SheetHeader.jsx";
import { gateway } from "../state/gateway.js";
import { closeSheet } from "../state/sheets.js";
import { showToast } from "../state/toast.js";

export function PasswordSheet() {
  const [errors, setErrors] = createSignal({});
  async function save(event) {
    event.preventDefault();
    const { currentPassword, newPassword } = Object.fromEntries(new FormData(event.currentTarget));
    try {
      await gateway.changePassword({ currentPassword, newPassword });
      showToast("Contraseña cambiada");
      await closeSheet();
    } catch (error) {
      setErrors({ ...error.fieldErrors, general: Object.keys(error.fieldErrors ?? {}).length ? null : error.message });
    }
  }
  return (
    <form onSubmit={save} noValidate>
      <SheetHeader title="Cambiar contraseña" />
      <div class="field" classList={{ "has-error": Boolean(errors().currentPassword) }}>
        <label for="current-password">Contraseña actual</label>
        <input id="current-password" name="currentPassword" type="password" autocomplete="current-password" />
        <Show when={errors().currentPassword}><p class="field-error">{errors().currentPassword}</p></Show>
      </div>
      <div class="field" classList={{ "has-error": Boolean(errors().newPassword) }}>
        <label for="new-password">Contraseña nueva</label>
        <p class="field-hint">Al menos 8 caracteres. Se cerrará la sesión en tus otros dispositivos.</p>
        <input id="new-password" name="newPassword" type="password" autocomplete="new-password" />
        <Show when={errors().newPassword}><p class="field-error">{errors().newPassword}</p></Show>
      </div>
      <Show when={errors().general}><p class="notice notice-alert" role="alert">{errors().general}</p></Show>
      <div class="form-actions"><button type="submit" class="button button-main">Cambiar contraseña</button></div>
    </form>
  );
}
