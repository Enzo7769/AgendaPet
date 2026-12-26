export class PetController {
  constructor({ petService, recordService }) {
    this.petService = petService;
    this.recordService = recordService;
  }

  getEverything = (request, response) => {
    response.json({ pets: this.petService.list(request.user.id), records: this.recordService.listAll(request.user.id) });
  };

  create = (request, response) => {
    response.status(201).json(this.petService.create(request.user.id, request.body));
  };

  update = async (request, response) => {
    response.json(await this.petService.update(request.user.id, request.params.petId, request.body));
  };

  delete = async (request, response) => {
    await this.petService.delete(request.user.id, request.params.petId);
    response.status(204).end();
  };
}
