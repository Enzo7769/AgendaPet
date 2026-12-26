import { addDays } from "../../../shared/dates.js";

// El servidor puede estar en otra zona horaria: en algún lugar del mundo ya es mañana,
// así que se acepta un día más. El formulario sí valida con el día exacto del usuario.
export const getLatestToday = () => addDays(new Date().toISOString().slice(0, 10), 1);
