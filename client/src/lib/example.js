import { recordTypes } from "../../../shared/definitions.js";
import { getToday } from "../../../shared/dates.js";
import { createExampleData } from "../../../shared/exampleData.js";
import { savePet, saveRecord } from "../state/petStore.js";

export async function addExamplePet() {
  const example = createExampleData(getToday());
  const pet = await savePet(example.pet);
  for (const recordType of recordTypes) {
    for (const record of example.records[recordType]) await saveRecord(recordType, { ...record, petId: pet.id });
  }
  return pet;
}
