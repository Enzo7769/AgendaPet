import { Show } from "solid-js";
import { getRecordDefinition } from "../../../shared/definitions.js";
import { DefinitionForm } from "../components/DefinitionForm.jsx";
import { Icon } from "../components/Icon.jsx";
import { SheetHeader } from "../components/SheetHeader.jsx";
import { deleteRecord, findPet, findRecord, saveRecord } from "../state/petStore.js";
import { closeSheet, openSheet } from "../state/sheets.js";
import { showToast } from "../state/toast.js";

export function RecordSheet(props) {
  const definition = () => getRecordDefinition(props.recordType);
  const savedRecord = () => props.recordId && findRecord(props.recordType, props.recordId);
  const petName = () => findPet(props.petId)?.name ?? "";

  async function save(values) {
    await saveRecord(props.recordType, { ...values, petId: props.petId, ...(props.recordId && { id: props.recordId }) });
    showToast(`${definition().singular} de ${petName()}: guardado`);
    await closeSheet();
  }
  const askToDelete = () => {
    const recordToDelete = savedRecord();
    const { recordType } = props;
    openSheet({
      kind: "confirm", title: "¿Borrar este registro?", message: "Se borra también lo que le hayas adjuntado. No se puede deshacer.", confirmLabel: "Borrar",
      onConfirm: async () => {
        await deleteRecord(recordType, recordToDelete);
        showToast("Registro borrado");
        await closeSheet();
      },
    });
  };
  return (
    <>
      <SheetHeader title={`${definition().singular} de ${petName()}`} />
      <DefinitionForm definition={definition()} initialValues={props.initialValues ?? savedRecord()} onSave={save}>
        <Show when={savedRecord()}>
          <button type="button" class="button button-text button-danger" onClick={askToDelete}><Icon name="trash" size={20} />Borrar</button>
        </Show>
      </DefinitionForm>
    </>
  );
}
