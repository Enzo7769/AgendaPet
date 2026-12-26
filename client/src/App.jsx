import { Match, onMount, Show, Switch } from "solid-js";
import { DogFace } from "./components/DogFace.jsx";
import { Navigation } from "./components/Navigation.jsx";
import { SheetHost } from "./components/SheetHost.jsx";
import { AccountPage } from "./pages/AccountPage.jsx";
import { AgendaPage } from "./pages/AgendaPage.jsx";
import { HomePage } from "./pages/HomePage.jsx";
import { PetPages } from "./pages/PetPages.jsx";
import { WelcomePage } from "./pages/WelcomePage.jsx";
import { loadStatus } from "./state/petStore.js";
import { route } from "./state/router.js";
import { leaveSession, session, startSession } from "./state/session.js";
import { keepSheetBetweenVersions } from "./state/sheets.js";
import { toast } from "./state/toast.js";

function StatusScreen(props) {
  return (
    <main class="status-screen">
      <DogFace label="" />
      <p role="status">{props.message}</p>
      <Show when={props.canRetry}>
        <button type="button" class="button button-main" onClick={startSession}>Probar de nuevo</button>
        <Show when={props.isExpired}><button type="button" class="button button-text" onClick={leaveSession}>Iniciar sesión</button></Show>
      </Show>
    </main>
  );
}

export function App() {
  onMount(async () => {
    await startSession();
    keepSheetBetweenVersions();
  });
  return (
    <>
      <Switch>
        <Match when={session().status === "loading"}><StatusScreen message="Buscando tus cosas" /></Match>
        <Match when={session().status === "failed"}><StatusScreen message={session().notice} canRetry /></Match>
        <Match when={session().status === "signedOut"}><WelcomePage /></Match>
        <Match when={loadStatus().name === "loading"}><StatusScreen message="Trayendo el historial" /></Match>
        <Match when={loadStatus().name === "failed"}><StatusScreen message={loadStatus().message} canRetry isExpired={loadStatus().status === 401} /></Match>
        <Match when={true}>
          <div class="app">
            <Navigation />
            <div class="app-content">
              <Show when={session().notice}><p class="notice notice-warn app-notice">{session().notice}</p></Show>
              <Switch fallback={<HomePage />}>
                <Match when={route().page === "agenda"}><AgendaPage /></Match>
                <Match when={route().page === "cuenta"}><AccountPage /></Match>
                <Match when={route().page === "pet"}><PetPages /></Match>
              </Switch>
            </div>
          </div>
        </Match>
      </Switch>
      <SheetHost />
      <div class="toast-place" role="status">
        <Show when={toast()}><p class={`toast toast-${toast().tone}`}>{toast().message}</p></Show>
      </div>
    </>
  );
}
