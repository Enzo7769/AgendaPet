import { createSignal, For, Show } from "solid-js";
import { createStore, unwrap } from "solid-js/store";
import { getToday } from "../../../shared/dates.js";
import { validate } from "../../../shared/validation.js";
import { keepDraft } from "../state/sheets.js";
import { Field } from "./Field.jsx";

function buildInitialValues(definition, savedValues) {
  return Object.fromEntries(definition.fields.map((field) => {
    const defaultValue = field.defaultValue === "today" ? getToday() : null;
    return [field.name, savedValues?.[field.name] ?? (savedValues?.id ? null : defaultValue)];
  }));
}

// Dibuja cualquier formulario a partir de su definición. onSave recibe los valores ya validados.
export function DefinitionForm(props) {
  /* eslint-disable solid/reactivity -- los valores iniciales se leen una sola vez, a propósito */
  const [values, setValues] = createStore(buildInitialValues(props.definition, props.initialValues));
  const isNew = !props.initialValues?.id;
  /* eslint-enable solid/reactivity */
  const [errors, setErrors] = createStore({});
  const [generalError, setGeneralError] = createSignal(null);
  const [isSaving, setIsSaving] = createSignal(false);
  let form;
  let moreDetails;

  const visibleFields = () => props.definition.fields.filter((field) => !field.editOnly || !isNew);
  const mainFields = () => visibleFields().filter((field) => !field.optional);
  const extraFields = () => visibleFields().filter((field) => field.optional);
  const hasExtraValues = () => extraFields().some((field) => values[field.name]);

  function changeValue(name, value) {
    setValues(name, value);
    setErrors(name, undefined);
    keepDraft({ ...structuredClone(unwrap(values)), ...(props.initialValues?.id && { id: props.initialValues.id }) });
  }

  function showErrors(newErrors) {
    setErrors(newErrors);
    const firstField = visibleFields().find((field) => newErrors[field.name]);
    if (!firstField) return;
    if (firstField.optional) moreDetails.open = true;
    const element = form.querySelector(`[data-field="${firstField.name}"]`);
    element.scrollIntoView({ block: "center" });
    element.querySelector("input, select, textarea, button")?.focus({ preventScroll: true });
  }

  async function submit(event) {
    event.preventDefault();
    if (isSaving()) return;
    setGeneralError(null);
    const outcome = validate(props.definition, unwrap(values), getToday());
    if (!outcome.isValid) {
      showErrors(outcome.errors);
      return;
    }
    setIsSaving(true);
    try {
      await props.onSave(outcome.values);
    } catch (error) {
      showErrors(error.fieldErrors ?? {});
      setGeneralError(error.message);
    } finally {
      setIsSaving(false);
    }
  }

  const renderField = (field) => (
    <Field field={field} value={values[field.name]} values={values} error={errors[field.name]}
      onChange={(value) => changeValue(field.name, value)} onError={(message) => setErrors(field.name, message ?? undefined)} />
  );

  return (
    <form ref={form} class="definition-form" onSubmit={submit} noValidate>
      <For each={mainFields()}>{renderField}</For>
      <Show when={extraFields().length > 0}>
        <details ref={moreDetails} open={hasExtraValues()}>
          <summary>Agregar más detalles</summary>
          <For each={extraFields()}>{renderField}</For>
        </details>
      </Show>
      <Show when={generalError()}><p class="notice notice-alert" role="alert">{generalError()}</p></Show>
      <div class="form-actions">
        <button type="submit" class="button button-main" disabled={isSaving()}>{isSaving() ? "Guardando" : props.saveLabel ?? "Guardar"}</button>
        {props.children}
      </div>
    </form>
  );
}
