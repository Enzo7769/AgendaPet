export class RecordController {
  constructor({ recordService }) {
    this.recordService = recordService;
  }

  create = (request, response) => {
    const { recordType } = request.params;
    response.status(201).json(this.recordService.create(request.user.id, recordType, request.body?.petId, request.body));
  };

  update = async (request, response) => {
    const { recordType, recordId } = request.params;
    response.json(await this.recordService.update(request.user.id, recordType, recordId, request.body));
  };

  delete = async (request, response) => {
    const { recordType, recordId } = request.params;
    await this.recordService.delete(request.user.id, recordType, recordId);
    response.status(204).end();
  };
}
