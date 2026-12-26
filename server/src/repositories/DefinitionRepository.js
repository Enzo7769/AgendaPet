import { createIdentifier } from "../../../shared/identifiers.js";

const encoders = {
  files: (value) => JSON.stringify(value ?? []),
  boolean: (value) => (value ? 1 : 0),
};

const decoders = {
  files: (value) => (value ? JSON.parse(value) : []),
  boolean: (value) => Boolean(value),
};

// Guarda y lee cualquier tabla descrita por una definición. Todas las consultas
// llevan el dueño: un usuario nunca puede tocar datos de otro.
export class DefinitionRepository {
  constructor(database, tableName, definition, { linkColumns = [] } = {}) {
    this.definition = definition;
    this.linkColumns = linkColumns;
    const fieldNames = definition.fields.map((field) => field.name);
    const insertNames = ["id", "ownerId", "createdAt", "updatedAt", ...linkColumns, ...fieldNames];
    const quote = (name) => `"${name}"`;

    this.insertStatement = database.prepare(
      `INSERT INTO ${quote(tableName)} (${insertNames.map(quote).join(", ")}) VALUES (${insertNames.map((name) => `:${name}`).join(", ")})`,
    );
    this.updateStatement = database.prepare(
      `UPDATE ${quote(tableName)} SET updatedAt = :updatedAt, ${fieldNames.map((name) => `${quote(name)} = :${name}`).join(", ")} WHERE id = :id AND ownerId = :ownerId`,
    );
    this.listStatement = database.prepare(`SELECT * FROM ${quote(tableName)} WHERE ownerId = ? ORDER BY createdAt, id`);
    this.findStatement = database.prepare(`SELECT * FROM ${quote(tableName)} WHERE id = ? AND ownerId = ?`);
    this.deleteStatement = database.prepare(`DELETE FROM ${quote(tableName)} WHERE id = ? AND ownerId = ?`);
  }

  encode(values) {
    return Object.fromEntries(this.definition.fields.map((field) => {
      const encodeValue = encoders[field.type];
      return [field.name, encodeValue ? encodeValue(values[field.name]) : values[field.name] ?? null];
    }));
  }

  decode(row) {
    if (!row) return null;
    const { ownerId: _ownerId, ...entity } = row;
    for (const field of this.definition.fields) {
      const decodeValue = decoders[field.type];
      if (decodeValue) entity[field.name] = decodeValue(entity[field.name]);
    }
    return entity;
  }

  listByOwner(ownerId) {
    return this.listStatement.all(ownerId).map((row) => this.decode(row));
  }

  find(id, ownerId) {
    return this.decode(this.findStatement.get(id, ownerId));
  }

  create(ownerId, values, links = {}) {
    const id = createIdentifier();
    const createdAt = new Date().toISOString();
    const linkValues = Object.fromEntries(this.linkColumns.map((name) => [name, links[name]]));
    this.insertStatement.run({ id, ownerId, createdAt, updatedAt: createdAt, ...linkValues, ...this.encode(values) });
    return this.find(id, ownerId);
  }

  update(id, ownerId, values) {
    this.updateStatement.run({ id, ownerId, updatedAt: new Date().toISOString(), ...this.encode(values) });
    return this.find(id, ownerId);
  }

  delete(id, ownerId) {
    return this.deleteStatement.run(id, ownerId).changes > 0;
  }
}
