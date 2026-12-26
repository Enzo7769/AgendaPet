import { Show } from "solid-js";
import { unwrap } from "solid-js/store";
import { getToday } from "../../../shared/dates.js";
import { Icon } from "../components/Icon.jsx";
import { gateway } from "../state/gateway.js";
import { data } from "../state/petStore.js";
import { deleteAccount, logout, session } from "../state/session.js";
import { closeSheet, openSheet } from "../state/sheets.js";
import { showError } from "../state/toast.js";

function downloadBackup() {
  const text = JSON.stringify(unwrap(data), null, 2);
  gateway.downloadFile(new Blob([text], { type: "application/json" }), `agendadog-respaldo-${getToday()}.json`).catch(showError);
}

const askToDeleteAccount = () => openSheet({
  kind: "confirm", needsPassword: true, title: "¿Borrar tu cuenta?", confirmLabel: "Borrar mi cuenta",
  message: "Se borran tus perros, su historial y todos los archivos. No se puede deshacer. Si quieres guardar algo, descarga antes tu respaldo.",
  onConfirm: async (password) => {
    await deleteAccount(password);
    await closeSheet();
  },
});

export function AccountPage() {
  return (
    <main class="page page-top page-narrow">
      <h1>Cuenta</h1>
      <Show when={gateway.features.accounts} fallback={
        <section><h2>Tus datos</h2><p>Entraste con tu cuenta de Claude. Lo que anotas queda guardado ahí y solo tú lo ves, en el teléfono y en el computador.</p></section>
      }>
        <section>
          <h2>{session().user?.name}</h2>
          <p>{session().user?.email}</p>
          <div class="button-stack">
            <button type="button" class="button button-quiet" onClick={() => openSheet({ kind: "password" })}>Cambiar contraseña</button>
            <button type="button" class="button button-quiet" onClick={() => logout().catch(showError)}><Icon name="leave" size={20} />Cerrar sesión</button>
          </div>
        </section>
        <section>
          <h2>Tenerla como aplicación</h2>
          <p><b>iPhone:</b> en Safari toca Compartir y luego "Agregar a inicio".</p>
          <p><b>Android:</b> en Chrome abre el menú de tres puntos y toca "Agregar a pantalla principal".</p>
        </section>
      </Show>
      <section>
        <h2>Respaldo</h2>
        <p>Descarga una copia de todo lo que has anotado. Las fotos y los PDF no van incluidos.</p>
        <button type="button" class="button button-quiet" onClick={downloadBackup}><Icon name="download" size={20} />Descargar mis datos</button>
      </section>
      <Show when={gateway.features.accounts}>
        <section><h2>Borrar la cuenta</h2><button type="button" class="button button-text button-danger" onClick={askToDeleteAccount}><Icon name="trash" size={20} />Borrar mi cuenta</button></section>
      </Show>
      <p class="disclaimer">AgendaDog ordena la información de tu perro, pero no reemplaza al veterinario. Ante una urgencia, llama a una clínica.</p>
    </main>
  );
}
