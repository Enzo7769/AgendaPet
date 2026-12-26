import { petDefinition, recordDefinitions } from "../../../shared/definitions.js";

const columnTypes = { number: "REAL", money: "REAL", boolean: "INTEGER" };
const describeColumn = (field) => `"${field.name}" ${columnTypes[field.type] ?? "TEXT"}`;

const accountTables = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    passwordHash TEXT NOT NULL,
    timeZone TEXT NOT NULL,
    calendarToken TEXT NOT NULL UNIQUE,
    createdAt TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS sessions (
    tokenHash TEXT PRIMARY KEY,
    userId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    expiresAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS sessionsByUser ON sessions(userId);
  CREATE TABLE IF NOT EXISTS files (
    id TEXT PRIMARY KEY,
    ownerId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    contentType TEXT NOT NULL,
    sizeBytes INTEGER NOT NULL,
    createdAt TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS filesByOwner ON files(ownerId);
`;

const baseColumns = [
  "id TEXT PRIMARY KEY",
  "ownerId TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE",
  "createdAt TEXT NOT NULL",
  "updatedAt TEXT NOT NULL",
];

function createDefinitionTable(database, tableName, definition, extraColumns = []) {
  const columns = [...baseColumns, ...extraColumns, ...definition.fields.map(describeColumn)];
  database.exec(`CREATE TABLE IF NOT EXISTS "${tableName}" (${columns.join(", ")});
    CREATE INDEX IF NOT EXISTS "${tableName}ByOwner" ON "${tableName}"(ownerId);`);

  // Si más adelante se agrega un campo a la definición, su columna se crea sola.
  const existingColumns = new Set(database.prepare(`PRAGMA table_info("${tableName}")`).all().map((column) => column.name));
  for (const field of definition.fields) {
    if (!existingColumns.has(field.name)) database.exec(`ALTER TABLE "${tableName}" ADD COLUMN ${describeColumn(field)}`);
  }
}

export function migrate(database) {
  database.exec(accountTables);
  createDefinitionTable(database, petDefinition.table, petDefinition);
  for (const definition of recordDefinitions) {
    createDefinitionTable(database, definition.type, definition, ["petId TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE"]);
    database.exec(`CREATE INDEX IF NOT EXISTS "${definition.type}ByPet" ON "${definition.type}"(petId)`);
  }
}
