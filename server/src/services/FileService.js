import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { createIdentifier } from "../../../shared/identifiers.js";
import { AppError } from "../errors/AppError.js";
import { detectContentType } from "./fileSignatures.js";

export class FileService {
  constructor({ fileRepository, uploadsFolder, maximumUserBytes }) {
    this.fileRepository = fileRepository;
    this.uploadsFolder = uploadsFolder;
    this.maximumUserBytes = maximumUserBytes;
  }

  getPath(fileId) {
    return path.join(this.uploadsFolder, fileId);
  }

  async save(ownerId, content, originalName) {
    if (!Buffer.isBuffer(content) || content.length === 0) throw new AppError(400, "El archivo llegó vacío. Prueba de nuevo.");
    const contentType = detectContentType(content);
    if (!contentType) throw new AppError(415, "Solo se pueden subir fotos (JPG, PNG, WebP) o PDF.");
    if (this.fileRepository.getUsedBytes(ownerId) + content.length > this.maximumUserBytes) {
      throw new AppError(413, "Ya no te queda espacio. Borra algún archivo antiguo para subir este.");
    }
    // eslint-disable-next-line no-control-regex
    const cleanName = originalName.replace(/[\u0000-\u001f\u007f/\\]/g, "").trim().slice(0, 120) || "archivo";
    const file = { id: createIdentifier(), ownerId, name: cleanName, contentType, sizeBytes: content.length, createdAt: new Date().toISOString() };
    await mkdir(this.uploadsFolder, { recursive: true });
    await writeFile(this.getPath(file.id), content, { mode: 0o600 });
    this.fileRepository.create(file);
    return { id: file.id, name: file.name, contentType };
  }

  get(ownerId, fileId) {
    const file = this.fileRepository.find(fileId, ownerId);
    if (!file) throw AppError.notFound("Ese archivo ya no existe.");
    return { ...file, path: this.getPath(file.id) };
  }

  async deleteMany(ownerId, fileIds) {
    for (const fileId of fileIds) {
      if (this.fileRepository.delete(fileId, ownerId)) await rm(this.getPath(fileId), { force: true });
    }
  }

  deleteAll(ownerId) {
    return this.deleteMany(ownerId, this.fileRepository.listByOwner(ownerId).map((file) => file.id));
  }
}
