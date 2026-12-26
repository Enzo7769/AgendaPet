import { createMemo, createRoot, createSignal } from "solid-js";
import { createStore, reconcile } from "solid-js/store";
import { buildAgenda } from "../../../shared/agenda.js";
import { recordTypes } from "../../../shared/definitions.js";
import { gateway } from "./gateway.js";

const createEmptyData = () => ({ pets: [], records: Object.fromEntries(recordTypes.map((recordType) => [recordType, []])) });

const [data, setData] = createStore(createEmptyData());
const [loadStatus, setLoadStatus] = createSignal({ name: "loading" });
let stopUpdates = () => {};

export { data, loadStatus };

export async function openPetStore() {
  setLoadStatus({ name: "loading" });
  try {
    stopUpdates = await gateway.openData((newData) => setData(reconcile(newData)));
    setLoadStatus({ name: "ready" });
  } catch (error) {
    setLoadStatus({ name: "failed", message: error.message, status: error.status });
  }
}

export function closePetStore() {
  stopUpdates();
  stopUpdates = () => {};
  setData(reconcile(createEmptyData()));
  setLoadStatus({ name: "loading" });
}

const placeEntity = (items, entity) => [...items.filter((item) => item.id !== entity.id), entity];
const removeEntity = (items, entity) => items.filter((item) => item.id !== entity.id);

export async function savePet(pet) {
  const savedPet = await gateway.savePet(pet);
  setData("pets", (pets) => (pets.some((item) => item.id === savedPet.id) ? pets.map((item) => (item.id === savedPet.id ? savedPet : item)) : [...pets, savedPet]));
  return savedPet;
}

export async function deletePet(pet) {
  await gateway.deletePet(pet);
  setData("pets", (pets) => removeEntity(pets, pet));
  for (const recordType of recordTypes) setData("records", recordType, (records) => records.filter((record) => record.petId !== pet.id));
}

export async function saveRecord(recordType, record) {
  const savedRecord = await gateway.saveRecord(recordType, record);
  setData("records", recordType, (records) => placeEntity(records, savedRecord));
  return savedRecord;
}

export async function deleteRecord(recordType, record) {
  await gateway.deleteRecord(recordType, record);
  setData("records", recordType, (records) => removeEntity(records, record));
}

export const findPet = (petId) => data.pets.find((pet) => pet.id === petId);
export const findRecord = (recordType, recordId) => data.records[recordType]?.find((record) => record.id === recordId);

// Registros de un perro, del más nuevo al más antiguo.
export function listRecords(petId, definition) {
  const getDate = (record) => record[definition.dateField] ?? "";
  return data.records[definition.type]
    .filter((record) => record.petId === petId)
    .sort((first, second) => getDate(second).localeCompare(getDate(first)) || (second.createdAt ?? "").localeCompare(first.createdAt ?? ""));
}

export const agenda = createRoot(() => createMemo(() => buildAgenda(data.pets, data.records)));
