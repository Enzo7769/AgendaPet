import { buildAgenda } from "../../../shared/agenda.js";
import { buildCalendarFile } from "../../../shared/calendarFile.js";
import { AppError } from "../errors/AppError.js";

// El calendario del teléfono no puede iniciar sesión, por eso el enlace lleva una
// clave secreta propia. Solo muestra la agenda y el usuario puede cambiarla.
export class CalendarService {
  constructor({ userRepository, petRepository, recordService }) {
    this.userRepository = userRepository;
    this.petRepository = petRepository;
    this.recordService = recordService;
  }

  buildFeed(calendarToken) {
    const user = this.userRepository.findByCalendarToken(calendarToken);
    if (!user) throw AppError.notFound("Este enlace de calendario ya no funciona.");
    const events = buildAgenda(this.petRepository.listByOwner(user.id), this.recordService.listAll(user.id));
    return buildCalendarFile(events, { timeZone: user.timeZone });
  }
}
