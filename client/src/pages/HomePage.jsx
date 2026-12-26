import { createMemo, createSignal, For, Show } from "solid-js";
import { isOverdue } from "../../../shared/agenda.js";
import { describeAge, describeRelativeDay, formatLongDate, getTimePart } from "../../../shared/dates.js";
import { DogFace } from "../components/DogFace.jsx";
import { EventRow } from "../components/EventRow.jsx";
import { Icon } from "../components/Icon.jsx";
import { PetPortrait } from "../components/PetPortrait.jsx";
import { addExamplePet } from "../lib/example.js";
import { agenda, data } from "../state/petStore.js";
import { getPetLink } from "../state/router.js";
import { openSheet } from "../state/sheets.js";
import { showError } from "../state/toast.js";

const UPCOMING_LIMIT = 4;

function FirstPet() {
  const [isLoading, setIsLoading] = createSignal(false);
  async function loadExample() {
    setIsLoading(true);
    await addExamplePet().catch(showError);
    setIsLoading(false);
  }
  return (
    <main class="first-pet">
      <DogFace label="Perro esperando" />
      <h1>¿A quién vamos a cuidar?</h1>
      <p>Crea la ficha de tu perro y empieza a guardar sus vacunas, exámenes y horas al veterinario.</p>
      <button type="button" class="button button-ball" onClick={() => openSheet({ kind: "pet" })} disabled={isLoading()}><Icon name="plus" size={22} />Agregar mi perro</button>
      <button type="button" class="button button-on-blue" onClick={loadExample} disabled={isLoading()}>{isLoading() ? "Preparando a Toby" : "Ver con un perro de ejemplo"}</button>
    </main>
  );
}

export function HomePage() {
  const overdueEvents = createMemo(() => agenda().filter((event) => isOverdue(event)));
  const upcomingEvents = createMemo(() => agenda().filter((event) => !isOverdue(event)));
  const nextEvent = () => upcomingEvents()[0];

  return (
    <Show when={data.pets.length > 0} fallback={<FirstPet />}>
      <main>
        <header class="home-poster">
          <Show when={nextEvent()} fallback={<><p>Agenda al día</p><h1>No hay nada pendiente por ahora</h1></>}>
            <p>Lo próximo de {nextEvent().petName}</p>
            <h1>{nextEvent().title} {describeRelativeDay(nextEvent().startsAt).toLowerCase()}</h1>
            <p>{formatLongDate(nextEvent().startsAt)}<Show when={getTimePart(nextEvent().startsAt)}> a las {getTimePart(nextEvent().startsAt)}</Show></p>
            <button type="button" class="button button-ball" onClick={() => openSheet({ kind: "event", eventId: nextEvent().id })}>Ver y pasar a mi teléfono</button>
          </Show>
        </header>

        <div class="page">
          <Show when={overdueEvents().length > 0}>
            <section class="overdue">
              <h2><Icon name="alert" size={22} />Se pasó la fecha</h2>
              <ul class="event-list"><For each={overdueEvents()}>{(event) => <EventRow event={event} />}</For></ul>
            </section>
          </Show>

          <section>
            <h2>{data.pets.length > 1 ? "Mis perros" : "Mi perro"}</h2>
            <ul class="pet-list">
              <For each={data.pets}>
                {(pet) => (
                  <li>
                    <a href={getPetLink(pet.id)} class="pet-link">
                      <PetPortrait pet={pet} />
                      <span class="pet-link-text"><b>{pet.name}</b><span>{describeAge(pet.birthDate) || "Edad sin anotar"}</span></span>
                      <Icon name="forward" />
                    </a>
                  </li>
                )}
              </For>
            </ul>
            <button type="button" class="button button-quiet" onClick={() => openSheet({ kind: "pet" })}><Icon name="plus" size={20} />Agregar otro perro</button>
          </section>

          <Show when={upcomingEvents().length > 1}>
            <section>
              <h2>Lo que viene después</h2>
              <ul class="event-list"><For each={upcomingEvents().slice(1, UPCOMING_LIMIT + 1)}>{(event) => <EventRow event={event} />}</For></ul>
              <Show when={upcomingEvents().length > UPCOMING_LIMIT + 1}><a href="#agenda" class="text-link">Ver toda la agenda</a></Show>
            </section>
          </Show>
        </div>
      </main>
    </Show>
  );
}
