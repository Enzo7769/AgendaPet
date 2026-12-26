import { For } from "solid-js";
import { data } from "../state/petStore.js";
import { getPetLink, route } from "../state/router.js";
import { openSheet } from "../state/sheets.js";
import { DogFace } from "./DogFace.jsx";
import { Icon } from "./Icon.jsx";
import { PetPortrait } from "./PetPortrait.jsx";

function NavigationLink(props) {
  return (
    <a href={`#${props.page}`} class="navigation-link" aria-current={route().page === props.page ? "page" : undefined}>
      <Icon name={props.icon} />
      <span>{props.label}</span>
    </a>
  );
}

export function Navigation() {
  const openAddSheet = () => openSheet({ kind: "add", petId: route().petId ?? null });
  return (
    <nav class="navigation" aria-label="Principal">
      <a href="#inicio" class="navigation-brand"><DogFace label="" /><span>AgendaDog</span></a>
      <NavigationLink page="inicio" icon="home" label="Inicio" />
      <NavigationLink page="agenda" icon="calendar" label="Agenda" />
      <button type="button" class="navigation-add" onClick={openAddSheet} disabled={data.pets.length === 0}>
        <Icon name="plus" size={26} /><span>Anotar</span>
      </button>
      <NavigationLink page="cuenta" icon="user" label="Cuenta" />
      <div class="navigation-pets">
        <For each={data.pets}>
          {(pet) => (
            <a href={getPetLink(pet.id)} class="navigation-link" aria-current={route().petId === pet.id ? "page" : undefined}>
              <PetPortrait pet={pet} size="tiny" /><span>{pet.name}</span>
            </a>
          )}
        </For>
      </div>
    </nav>
  );
}
