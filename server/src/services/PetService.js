import { petDefinition } from "../../../shared/definitions.js";
import { validate } from "../../../shared/validation.js";
import { AppError } from "../errors/AppError.js";
import { getLatestToday } from "./latestToday.js";

export class PetService {
  constructor({ petRepository, recordService, fileService }) {
    this.petRepository = petRepository;
    this.recordService = recordService;
    this.fileService = fileService;
  }

  list(ownerId) {
    return this.petRepository.listByOwner(ownerId);
  }

  get(ownerId, petId) {
    const pet = this.petRepository.find(petId, ownerId);
    if (!pet) throw AppError.notFound("No encontramos a ese perro.");
    return pet;
  }

  readValues(input) {
    const { values, errors, isValid } = validate(petDefinition, input, getLatestToday());
    if (!isValid) throw AppError.invalid(errors);
    return values;
  }

  create(ownerId, input) {
    return this.petRepository.create(ownerId, this.readValues(input));
  }

  async update(ownerId, petId, input) {
    const previousPet = this.get(ownerId, petId);
    const updatedPet = this.petRepository.update(petId, ownerId, this.readValues(input));
    if (previousPet.photoFileId && previousPet.photoFileId !== updatedPet.photoFileId) {
      await this.fileService.deleteMany(ownerId, [previousPet.photoFileId]);
    }
    return updatedPet;
  }

  async delete(ownerId, petId) {
    const pet = this.get(ownerId, petId);
    const fileIds = this.recordService.listFileIds(ownerId, petId);
    this.petRepository.delete(petId, ownerId); // sus registros se borran en cascada
    await this.fileService.deleteMany(ownerId, [...fileIds, pet.photoFileId].filter(Boolean));
  }
}
