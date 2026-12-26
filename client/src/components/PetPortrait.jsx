import { Show } from "solid-js";
import { DogFace } from "./DogFace.jsx";
import { StoredImage } from "./StoredImage.jsx";

// Foto redonda rodeada por el collar del perro, con su placa colgando.
export function PetPortrait(props) {
  return (
    <span class={`portrait portrait-${props.size ?? "medium"} collar-${props.pet.collarColor ?? "azul"}`}>
      <span class="portrait-frame">
        <Show when={props.pet.photoFileId} fallback={<DogFace label={`Dibujo de ${props.pet.name}`} />}>
          <StoredImage fileId={props.pet.photoFileId} alt={`Foto de ${props.pet.name}`} />
        </Show>
      </span>
      <span class="portrait-tag" aria-hidden="true" />
    </span>
  );
}
