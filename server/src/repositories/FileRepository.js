export class FileRepository {
  constructor(database) {
    this.insertStatement = database.prepare(
      "INSERT INTO files (id, ownerId, name, contentType, sizeBytes, createdAt) VALUES (:id, :ownerId, :name, :contentType, :sizeBytes, :createdAt)",
    );
    this.findStatement = database.prepare("SELECT * FROM files WHERE id = ? AND ownerId = ?");
    this.listStatement = database.prepare("SELECT * FROM files WHERE ownerId = ?");
    this.usageStatement = database.prepare("SELECT COALESCE(SUM(sizeBytes), 0) AS totalBytes FROM files WHERE ownerId = ?");
    this.deleteStatement = database.prepare("DELETE FROM files WHERE id = ? AND ownerId = ?");
  }

  create(file) { this.insertStatement.run(file); }
  find(id, ownerId) { return this.findStatement.get(id, ownerId) ?? null; }
  listByOwner(ownerId) { return this.listStatement.all(ownerId); }
  getUsedBytes(ownerId) { return this.usageStatement.get(ownerId).totalBytes; }
  delete(id, ownerId) { return this.deleteStatement.run(id, ownerId).changes > 0; }
}
