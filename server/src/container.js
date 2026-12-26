import { petDefinition, recordDefinitions } from "../../shared/definitions.js";
import { AuthController } from "./controllers/AuthController.js";
import { CalendarController } from "./controllers/CalendarController.js";
import { FileController } from "./controllers/FileController.js";
import { PetController } from "./controllers/PetController.js";
import { RecordController } from "./controllers/RecordController.js";
import { openDatabase } from "./database/connection.js";
import { DefinitionRepository } from "./repositories/DefinitionRepository.js";
import { FileRepository } from "./repositories/FileRepository.js";
import { SessionRepository } from "./repositories/SessionRepository.js";
import { UserRepository } from "./repositories/UserRepository.js";
import { AuthService } from "./services/AuthService.js";
import { CalendarService } from "./services/CalendarService.js";
import { FileService } from "./services/FileService.js";
import { PasswordHasher } from "./services/PasswordHasher.js";
import { PetService } from "./services/PetService.js";
import { RecordService } from "./services/RecordService.js";

// Único lugar donde se conectan las piezas. Cada clase recibe lo que necesita,
// así cualquiera se puede reemplazar (por ejemplo, SQLite por PostgreSQL).
export function createContainer(environment) {
  const database = openDatabase(environment.databasePath);

  const userRepository = new UserRepository(database);
  const sessionRepository = new SessionRepository(database);
  const fileRepository = new FileRepository(database);
  const petRepository = new DefinitionRepository(database, petDefinition.table, petDefinition);
  const recordRepositories = new Map(recordDefinitions.map((definition) => [
    definition.type,
    new DefinitionRepository(database, definition.type, definition, { linkColumns: ["petId"] }),
  ]));

  const { uploadsFolder, maximumUserBytes, sessionDays, publicUrl } = environment;
  const fileService = new FileService({ fileRepository, uploadsFolder, maximumUserBytes });
  const recordService = new RecordService({ recordRepositories, petRepository, fileService });
  const petService = new PetService({ petRepository, recordService, fileService });
  const calendarService = new CalendarService({ userRepository, petRepository, recordService });
  const authService = new AuthService({ userRepository, sessionRepository, passwordHasher: new PasswordHasher(), fileService, sessionDays });

  return {
    environment, database, userRepository, authService,
    authController: new AuthController({ authService, publicUrl }),
    petController: new PetController({ petService, recordService }),
    recordController: new RecordController({ recordService }),
    fileController: new FileController({ fileService }),
    calendarController: new CalendarController({ calendarService }),
  };
}
