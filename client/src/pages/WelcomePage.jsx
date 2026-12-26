import { createSignal, For, Show } from "solid-js";
import { DogFace } from "../components/DogFace.jsx";
import { gateway } from "../state/gateway.js";
import { login, register } from "../state/session.js";

const nameField = { name: "name", label: "Tu nombre", type: "text", autocomplete: "given-name" };
const emailField = { name: "email", label: "Correo", type: "email", autocomplete: "email", inputMode: "email" };

const modes = {
  register: {
    title: "Crea tu cuenta", action: "Crear mi cuenta", working: "Creando tu cuenta", send: register,
    fields: [nameField, emailField, { name: "password", label: "Contraseña", type: "password", autocomplete: "new-password", hint: "Al menos 8 caracteres." }],
    otherMode: "login", otherText: "¿Ya tienes cuenta?", otherAction: "Iniciar sesión",
  },
  login: {
    title: "Hola de nuevo", action: "Iniciar sesión", working: "Entrando", send: login,
    fields: [emailField, { name: "password", label: "Contraseña", type: "password", autocomplete: "current-password" }],
    otherMode: "register", otherText: "¿Es tu primera vez?", otherAction: "Crear una cuenta",
  },
  recover: {
    title: "Recuperar contraseña", action: "Enviarme el correo", working: "Enviando", send: (values) => gateway.recoverPassword(values),
    fields: [emailField], doneText: "Listo. Si ese correo tiene cuenta, te llegará un enlace para crear otra contraseña. Revisa también el spam.",
    otherMode: "login", otherText: "¿Te acordaste?", otherAction: "Iniciar sesión",
  },
};

export function WelcomePage() {
  const [modeName, setModeName] = createSignal("register");
  const [errors, setErrors] = createSignal({});
  const [isPasswordVisible, setIsPasswordVisible] = createSignal(false);
  const [isWorking, setIsWorking] = createSignal(false);
  const [doneText, setDoneText] = createSignal(null);
  const mode = () => modes[modeName()];

  async function submit(event) {
    event.preventDefault();
    setIsWorking(true);
    setErrors({});
    setDoneText(null);
    try {
      const currentMode = mode();
      await currentMode.send(Object.fromEntries(new FormData(event.currentTarget)));
      if (currentMode.doneText) {
        setDoneText(currentMode.doneText);
        setIsWorking(false);
      }
    } catch (error) {
      const fieldErrors = error.fieldErrors ?? {};
      setErrors({ ...fieldErrors, general: Object.keys(fieldErrors).length ? null : error.message });
      setIsWorking(false);
    }
  }
  const changeMode = (newModeName) => {
    setErrors({});
    setDoneText(null);
    setModeName(newModeName);
  };

  return (
    <main class="welcome">
      <section class="welcome-poster">
        <p class="welcome-brand">AgendaDog</p>
        <h1>Todo el historial de tu perro, en tu bolsillo</h1>
        <p>Vacunas, exámenes, remedios y su próxima hora al veterinario.</p>
        <DogFace label="Perro asomado" />
        <span class="welcome-paw welcome-paw-left" /><span class="welcome-paw welcome-paw-right" />
      </section>
      <section class="welcome-panel">
        <form onSubmit={submit} noValidate>
          <h2>{mode().title}</h2>
          <For each={mode().fields}>
            {(field) => (
              <div class="field" classList={{ "has-error": Boolean(errors()[field.name]) }}>
                <label for={`account-${field.name}`}>{field.label}</label>
                <Show when={field.hint}><p class="field-hint">{field.hint}</p></Show>
                <div class="password-input">
                  <input id={`account-${field.name}`} name={field.name} type={field.type === "password" && isPasswordVisible() ? "text" : field.type}
                    autocomplete={field.autocomplete} inputmode={field.inputMode} autocapitalize={field.name === "name" ? "words" : "none"} aria-invalid={errors()[field.name] ? "true" : undefined} />
                  <Show when={field.type === "password"}>
                    <button type="button" class="button button-text" aria-pressed={isPasswordVisible()} onClick={() => setIsPasswordVisible(!isPasswordVisible())}>{isPasswordVisible() ? "Ocultar" : "Ver"}</button>
                  </Show>
                </div>
                <Show when={errors()[field.name]}><p class="field-error" role="alert">{errors()[field.name]}</p></Show>
              </div>
            )}
          </For>
          <Show when={errors().general}><p class="notice notice-alert" role="alert">{errors().general}</p></Show>
          <button type="submit" class="button button-main button-wide" disabled={isWorking()}>{isWorking() ? mode().working : mode().action}</button>
          <Show when={doneText()}><p class="notice notice-good" role="status">{doneText()}</p></Show>
          <Show when={modeName() === "login" && gateway.features.passwordRecovery}>
            <p class="welcome-switch"><button type="button" class="link-button" onClick={() => changeMode("recover")}>Olvidé mi contraseña</button></p>
          </Show>
          <p class="welcome-switch">{mode().otherText} <button type="button" class="link-button" onClick={() => changeMode(mode().otherMode)}>{mode().otherAction}</button></p>
        </form>
      </section>
    </main>
  );
}
