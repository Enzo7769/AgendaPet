import { createResource, Show } from "solid-js";
import { downloadCalendar } from "../lib/calendar.js";
import { gateway } from "../state/gateway.js";
import { agenda } from "../state/petStore.js";
import { showError, showToast } from "../state/toast.js";
import { Icon } from "./Icon.jsx";

const PRIVATE_HOST_PATTERN = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|.*\.local$)/;

export function PhoneSync() {
  const canSubscribe = gateway.features.subscription;
  const [calendarUrl, { mutate }] = createResource(() => (canSubscribe ? gateway.getCalendarUrl().catch(() => null) : null));
  const webcalUrl = () => calendarUrl().replace(/^https?:/, "webcal:");
  const isPrivateAddress = () => PRIVATE_HOST_PATTERN.test(new URL(calendarUrl()).hostname);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(calendarUrl());
      showToast("Enlace copiado");
    } catch {
      showToast("Mantén presionado el enlace para copiarlo", "warn");
    }
  }
  async function renewLink() {
    try {
      mutate(await gateway.renewCalendarUrl());
      showToast("Enlace nuevo listo. El anterior ya no funciona.");
    } catch (error) {
      showError(error);
    }
  }

  return (
    <section class="sync">
      <h2><Icon name="smartphone" />En el calendario de tu teléfono</h2>
      <Show when={calendarUrl()}>
        <p>Conéctalo una vez y las citas nuevas aparecen solas.</p>
        <div class="button-stack">
          <a class="button button-main" href={webcalUrl()}>Conectar mi iPhone</a>
          <a class="button button-quiet" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl())}`} target="_blank" rel="noopener">Conectar Google Calendar (Android)</a>
        </div>
        <Show when={isPrivateAddress()}><p class="notice notice-warn">Esta página todavía funciona solo en tu red. Para que Google la pueda leer, tiene que estar publicada en internet.</p></Show>
        <details>
          <summary>Usar otro calendario</summary>
          <p>Copia este enlace en la opción "suscribirse a un calendario". Es privado: quien lo tenga puede ver tu agenda.</p>
          <p class="sync-link">{calendarUrl()}</p>
          <div class="button-row">
            <button type="button" class="button button-quiet" onClick={copyLink}><Icon name="copy" size={20} />Copiar enlace</button>
            <button type="button" class="button button-text" onClick={renewLink}>Cambiar enlace</button>
          </div>
        </details>
      </Show>
      <Show when={!canSubscribe}><p>Pasa todas las fechas de una vez, o toca cualquiera de la lista para agregarla a Google Calendar.</p></Show>
      <button type="button" class="button" classList={{ "button-main": !canSubscribe, "button-quiet": canSubscribe }} disabled={agenda().length === 0} onClick={() => downloadCalendar(agenda(), "agendadog.ics").catch(showError)}>
        <Icon name="download" size={20} />Descargar todas las fechas
      </button>
    </section>
  );
}
