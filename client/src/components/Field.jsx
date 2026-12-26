import { For, Match, Show, Switch } from "solid-js";
import { collarColors } from "../../../shared/definitions.js";
import { addMonths, getDatePart, getTimePart, getToday } from "../../../shared/dates.js";
import { FilesField, PhotoField } from "./FileFields.jsx";

const DEFAULT_TIME = "10:00";
const inputTypes = { phone: "tel" };
const describeMonths = (months) => ({ 1: "En 1 mes", 12: "En 1 año" })[months] ?? `En ${months} meses`;

function OptionChips(props) {
  return (
    <div class="option-chips" role={props.isChoice ? "radiogroup" : "group"} aria-label={props.label}>
      <For each={props.options}>
        {(option) => (
          <button type="button" class="option-chip" role={props.isChoice ? "radio" : undefined}
            aria-checked={props.isChoice ? props.value === option : undefined} aria-pressed={props.isChoice ? undefined : props.value === option}
            onClick={() => props.onChange(props.value === option ? null : option)}>
            {option}
          </button>
        )}
      </For>
    </div>
  );
}

function CollarChoice(props) {
  return (
    <div class="collar-choice" role="radiogroup" aria-label="Color de su collar">
      <For each={collarColors}>
        {(color) => (
          <button type="button" role="radio" class={`collar-option collar-${color}`} aria-checked={(props.value ?? "azul") === color} aria-label={color} onClick={() => props.onChange(color)} />
        )}
      </For>
    </div>
  );
}

function DateTimeInputs(props) {
  const changeDate = (date) => props.onChange(date ? `${date}T${getTimePart(props.value) || DEFAULT_TIME}` : null);
  const changeTime = (time) => props.onChange(`${getDatePart(props.value) || getToday()}T${time || DEFAULT_TIME}`);
  return (
    <div class="date-time">
      <input id={props.id} type="date" value={getDatePart(props.value)} onChange={(event) => changeDate(event.currentTarget.value)} aria-invalid={props.isInvalid} aria-label={`${props.label} Día`} />
      <input id={`${props.id}-time`} type="time" value={getTimePart(props.value)} onChange={(event) => changeTime(event.currentTarget.value)} aria-invalid={props.isInvalid} aria-label={`${props.label} Hora`} />
      <Show when={props.value}><button type="button" class="button button-text" onClick={() => props.onChange(null)}>Quitar</button></Show>
    </div>
  );
}

// props: field, value, values (todo el formulario), error, onChange, onError
export function Field(props) {
  /* eslint-disable solid/reactivity -- el tipo y el nombre de un campo no cambian */
  const id = `field-${props.field.name}`;
  const isInvalid = () => (props.error ? "true" : undefined);
  const describedBy = () => [props.error && `${id}-error`, props.field.hint && `${id}-hint`].filter(Boolean).join(" ") || undefined;
  const isGroup = ["choice", "collar", "photo"].includes(props.field.type);
  /* eslint-enable solid/reactivity */
  const shortcutBase = () => props.field.shortcuts && props.values[props.field.shortcuts.from];

  return (
    <div class="field" classList={{ "has-error": Boolean(props.error) }} data-field={props.field.name}>
      <Show when={props.field.type !== "boolean" && props.field.type !== "photo"}>
        <label for={isGroup ? undefined : id} id={`${id}-label`}>
          {props.field.label}<Show when={!props.field.required && !props.field.optional && props.field.type !== "collar"}><span class="field-optional"> (opcional)</span></Show>
        </label>
      </Show>
      <Show when={props.field.hint}><p class="field-hint" id={`${id}-hint`}>{props.field.hint}</p></Show>

      <Switch>
        <Match when={props.field.type === "textarea"}>
          <textarea id={id} rows="3" value={props.value ?? ""} placeholder={props.field.placeholder} onInput={(event) => props.onChange(event.currentTarget.value)} aria-invalid={isInvalid()} aria-describedby={describedBy()} />
        </Match>
        <Match when={props.field.type === "select"}>
          <select id={id} value={props.value ?? ""} onChange={(event) => props.onChange(event.currentTarget.value)} aria-invalid={isInvalid()} aria-describedby={describedBy()}>
            <option value="">Elige uno</option>
            <For each={props.field.options}>{(option) => <option value={option} selected={option === props.value}>{option}</option>}</For>
          </select>
        </Match>
        <Match when={props.field.type === "choice"}>
          <OptionChips options={props.field.options} value={props.value} onChange={props.onChange} isChoice label={props.field.label} />
        </Match>
        <Match when={props.field.type === "suggest"}>
          <input id={id} type="text" value={props.value ?? ""} placeholder={props.field.placeholder} onInput={(event) => props.onChange(event.currentTarget.value)} aria-invalid={isInvalid()} aria-describedby={describedBy()} autocomplete="off" />
          <OptionChips options={props.field.options} value={props.value} onChange={props.onChange} label={`Sugerencias para ${props.field.label}`} />
        </Match>
        <Match when={props.field.type === "collar"}><CollarChoice value={props.value} onChange={props.onChange} /></Match>
        <Match when={props.field.type === "date"}>
          <input id={id} type="date" value={props.value ?? ""} max={props.field.notFuture ? getToday() : undefined} onChange={(event) => props.onChange(event.currentTarget.value || null)} aria-invalid={isInvalid()} aria-describedby={describedBy()} />
          <Show when={shortcutBase()}>
            <div class="option-chips" role="group" aria-label="Fechas rápidas">
              <For each={props.field.shortcuts.months}>
                {(months) => {
                  const targetDate = () => addMonths(shortcutBase(), months);
                  return <button type="button" class="option-chip" aria-pressed={props.value === targetDate()} onClick={() => props.onChange(props.value === targetDate() ? null : targetDate())}>{describeMonths(months)}</button>;
                }}
              </For>
            </div>
          </Show>
        </Match>
        <Match when={props.field.type === "datetime"}><DateTimeInputs id={id} label={props.field.label} value={props.value} isInvalid={isInvalid()} onChange={props.onChange} /></Match>
        <Match when={props.field.type === "number" || props.field.type === "money"}>
          <div class="number-input">
            <Show when={props.field.type === "money"}><span>$</span></Show>
            <input id={id} type="text" inputmode={props.field.decimals ? "decimal" : "numeric"} value={props.value ?? ""} onInput={(event) => props.onChange(event.currentTarget.value)} aria-invalid={isInvalid()} aria-describedby={describedBy()} autocomplete="off" />
            <Show when={props.field.unit}><span>{props.field.unit}</span></Show>
          </div>
        </Match>
        <Match when={props.field.type === "boolean"}>
          <label class="check"><input id={id} type="checkbox" checked={props.value} onChange={(event) => props.onChange(event.currentTarget.checked)} />{props.field.label}</label>
        </Match>
        <Match when={props.field.type === "files"}><FilesField id={id} value={props.value} onChange={props.onChange} onError={props.onError} /></Match>
        <Match when={props.field.type === "photo"}><PhotoField value={props.value} collarColor={props.values.collarColor} onChange={props.onChange} onError={props.onError} /></Match>
        <Match when={true}>
          <input id={id} type={inputTypes[props.field.type] ?? "text"} inputmode={props.field.inputMode} value={props.value ?? ""} placeholder={props.field.placeholder} onInput={(event) => props.onChange(event.currentTarget.value)} aria-invalid={isInvalid()} aria-describedby={describedBy()} autocomplete="off" />
        </Match>
      </Switch>
      <Show when={props.error}><p class="field-error" id={`${id}-error`}>{props.error}</p></Show>
    </div>
  );
}
