function readFileName(request) {
  try {
    return decodeURIComponent(request.get("X-File-Name") ?? "");
  } catch {
    return "";
  }
}

export class FileController {
  constructor({ fileService }) {
    this.fileService = fileService;
  }

  upload = async (request, response) => {
    response.status(201).json(await this.fileService.save(request.user.id, request.body, readFileName(request)));
  };

  download = (request, response, next) => {
    const file = this.fileService.get(request.user.id, request.params.fileId);
    response.set({
      "Content-Type": file.contentType,
      "Content-Disposition": `inline; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      // Algunos navegadores no muestran el PDF si se prohíben los objetos.
      "Content-Security-Policy": "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; object-src 'self'; frame-ancestors 'none'",
      "Cache-Control": "private, max-age=31536000, immutable",
    });
    response.sendFile(file.path, { dotfiles: "allow", cacheControl: false }, (error) => error && next(error));
  };
}
