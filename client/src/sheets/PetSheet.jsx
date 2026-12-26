import { Show } from "solid-js";
import { petDefinition } from "../../../shared/definitions.js";
import { DefinitionForm } from "../components/DefinitionForm.jsx";
import { Icon } from "../components/Icon.jsx";
import { SheetHeader } from "../components/SheetHeader.jsx";
import { deletePet, findPet, savePet } from "../state/petStore.js";
import { getPetLink, navigate } from "../state/router.js";
import { closeSheet, openSheet } from "../state/sheets.js";
import { showToast } from "../state/toast.js";

const photoField = petDefinition.fields.find((field) => field.type === "photo");
const formDefinition = { ...petDefinition, fields: [photoField, ...petDefinition.fields.filter((field) => field !== photoField)] };

export function PetSheet(props) {
  const savedPet = () => props.petId && findPet(props.petId);
  async function save(values) {
    const { petId } = props;
    const pet = await savePet({ ...values, collarColor: values.collarColor ?? "azul", ...(petId && { id: petId }) });
    showToast(petId ? "Cambios guardados" : `${pet.name} ya tiene su ficha`);
    await closeSheet();
    if (!petId) navigate(getPetLink(pet.id));
  }
  const askToDelete = () => {
    const petToDelete = savedPet();
    openSheet({
      kind: "confirm", title: `¿Borrar a ${petToDelete.name}?`, message: "Se borra todo su historial, sus exámenes y sus archivos. No se puede deshacer.", confirmLabel: `Borrar a ${petToDelete.name}`,
      onConfirm: async () => {
        await closeSheet();
        navigate("#inicio");
        await deletePet(petToDelete);
        showToast("Ficha borrada");
      },
    });
  };
  return (
    <>
      <SheetHeader title={savedPet() ? `Datos de ${savedPet().name}` : "Agregar un perro"} />
      <DefinitionForm definition={formDefinition} initialValues={props.initialValues ?? savedPet() ?? undefined} onSave={save}>
        <Show when={savedPet()}>
          <button type="button" class="button button-text button-danger" onClick={askToDelete}><Icon name="trash" size={20} />Borrar perro</button>
        </Show>
      </DefinitionForm>
    </>
  );
}
