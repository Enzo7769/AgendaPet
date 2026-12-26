import { getPetLink } from "../state/router.js";
import { Icon } from "./Icon.jsx";
import { PetPortrait } from "./PetPortrait.jsx";

export function PageHeader(props) {
  return (
    <header class="page-header">
      <a href={getPetLink(props.pet.id)} class="page-header-back"><Icon name="back" /><PetPortrait pet={props.pet} size="tiny" /><span>{props.pet.name}</span></a>
      <h1>{props.title}</h1>
    </header>
  );
}
