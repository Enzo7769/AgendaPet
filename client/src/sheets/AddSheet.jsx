import { createSignal, For, Show } from "solid-js";
import { recordDefinitions } from "../../../shared/definitions.js";
import { Icon } from "../components/Icon.jsx";
import { PetPortrait } from "../components/PetPortrait.jsx";
import { SheetHeader } from "../components/SheetHeader.jsx";
import { data, findPet } from "../state/petStore.js";
import { openSheet } from "../state/sheets.js";

export function AddSheet(props) {
  // eslint-disable-next-line solid/reactivity -- solo es el perro marcado al abrir
  const [petId, setPetId] = createSignal(findPet(props.petId)?.id ?? data.pets[0]?.id);
  return (
    <>
      <SheetHeader title={data.pets.length > 1 ? "¿Qué quieres anotar?" : `¿Qué quieres anotar de ${findPet(petId())?.name ?? "tu perro"}?`} />
      <Show when={data.pets.length > 1}>
        <div class="pet-choice" role="radiogroup" aria-label="¿De qué perro?">
          <For each={data.pets}>
            {(pet) => (
              <button type="button" role="radio" aria-checked={petId() === pet.id} onClick={() => setPetId(pet.id)}>
                <PetPortrait pet={pet} size="small" /><span>{pet.name}</span>
              </button>
            )}
          </For>
        </div>
      </Show>
      <ul class="add-options">
        <For each={recordDefinitions}>
          {(definition) => (
            <li>
              <button type="button" onClick={() => openSheet({ kind: "record", recordType: definition.type, petId: petId() })}>
                <Icon name={definition.icon} size={28} /><span>{definition.singular}</span>
              </button>
            </li>
          )}
        </For>
      </ul>
    </>
  );
}
