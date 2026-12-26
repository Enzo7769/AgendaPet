import { getRecordDefinition, recordTypes } from "../../../shared/definitions.js";
import { validate } from "../../../shared/validation.js";
import { AppError } from "../errors/AppError.js";
import { getLatestToday } from "./latestToday.js";

const getFileIds = (record) => (record.attachments ?? []).map((file) => file.id);

export class RecordService {
  constructor({ recordRepositories, petRepository, fileService }) {
    this.recordRepositories = recordRepositories;
    this.petRepository = petRepository;
    this.fileService = fileService;
  }

  getRepository(recordType) {
    const repository = this.recordRepositories.get(recordType);
    if (!repository) throw AppError.notFound("Ese tipo de registro no existe.");
    return repository;
  }

  listAll(ownerId) {
    return Object.fromEntries(recordTypes.map((recordType) => [recordType, this.getRepository(recordType).listByOwner(ownerId)]));
  }

  get(ownerId, recordType, recordId) {
    const record = this.getRepository(recordType).find(recordId, ownerId);
    if (!record) throw AppError.notFound("Ese registro ya no existe.");
    return record;
  }

  readValues(recordType, input) {
    const { values, errors, isValid } = validate(getRecordDefinition(recordType), input, getLatestToday());
    if (!isValid) throw AppError.invalid(errors);
    return values;
  }

  create(ownerId, recordType, petId, input) {
    const repository = this.getRepository(recordType);
    if (typeof petId !== "string" || !this.petRepository.find(petId, ownerId)) throw AppError.notFound("No encontramos a ese perro.");
    return repository.create(ownerId, this.readValues(recordType, input), { petId });
  }

  async update(ownerId, recordType, recordId, input) {
    const previousRecord = this.get(ownerId, recordType, recordId);
    const updatedRecord = this.getRepository(recordType).update(recordId, ownerId, this.readValues(recordType, input));
    const keptFileIds = new Set(getFileIds(updatedRecord));
    await this.fileService.deleteMany(ownerId, getFileIds(previousRecord).filter((fileId) => !keptFileIds.has(fileId)));
    return updatedRecord;
  }

  async delete(ownerId, recordType, recordId) {
    const record = this.get(ownerId, recordType, recordId);
    this.getRepository(recordType).delete(recordId, ownerId);
    await this.fileService.deleteMany(ownerId, getFileIds(record));
  }

  listFileIds(ownerId, petId) {
    return Object.values(this.listAll(ownerId)).flat().filter((record) => record.petId === petId).flatMap(getFileIds);
  }
}
