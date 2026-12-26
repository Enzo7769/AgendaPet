// Perro inventado para probar la página sin tener que escribir todo a mano.
import { addDays, addMonths } from "./dates.js";

export function createExampleData(today) {
  const monthsAgo = (months) => addMonths(today, -months);
  const daysFromNow = (days) => addDays(today, days);

  return {
    pet: {
      name: "Toby", birthDate: addDays(monthsAgo(70), -9), sex: "Macho", breed: "Mestizo", collarColor: "azul",
      allergies: "Pollo", conditions: "Displasia leve de cadera", sterilized: "Sí", coat: "Café con blanco",
      vetName: "Dra. de ejemplo", notes: "Este es un perro de ejemplo. Puedes borrarlo cuando quieras.",
    },
    records: {
      visits: [
        { date: monthsAgo(1), reason: "Cojera", diagnosis: "Dolor en la cadera derecha. Sospecha de displasia.", treatment: "Antiinflamatorio por 7 días, reposo y radiografía de cadera.", clinic: "Clínica de ejemplo", cost: 28000 },
        { date: monthsAgo(6), reason: "Control", diagnosis: "Sano. Algo de sarro.", treatment: "Cepillar los dientes 3 veces por semana.", clinic: "Clínica de ejemplo", cost: 25000 },
        { date: monthsAgo(11), reason: "Piel u oídos", diagnosis: "Alergia alimentaria al pollo.", treatment: "Cambiar a comida sin pollo.", clinic: "Clínica de ejemplo", cost: 25000 },
      ],
      exams: [
        { examType: "Radiografía", detail: "Cadera", requestedDate: monthsAgo(1), scheduledAt: `${daysFromNow(6)}T10:30`, preparation: "Ayuno de 8 horas", place: "Clínica de ejemplo" },
        { examType: "Examen de sangre", detail: "Perfil bioquímico", requestedDate: monthsAgo(1), performedDate: addDays(monthsAgo(1), 2), resultLevel: "Normal", result: "Riñón e hígado dentro de lo normal.", cost: 32000 },
        { examType: "Ecografía", detail: "Abdomen", requestedDate: monthsAgo(11), performedDate: addDays(monthsAgo(11), 4), resultLevel: "Hay que controlar", result: "Leve inflamación intestinal. Repetir si vuelven los vómitos.", cost: 40000 },
      ],
      appointments: [
        { appointmentType: "Control", scheduledAt: `${daysFromNow(14)}T17:00`, place: "Clínica de ejemplo", notes: "Llevar la radiografía." },
      ],
      vaccines: [
        { vaccineName: "Óctuple", date: monthsAgo(11), nextDate: addMonths(today, 1), clinic: "Clínica de ejemplo" },
        { vaccineName: "Antirrábica", date: monthsAgo(6), nextDate: addMonths(today, 6), clinic: "Clínica de ejemplo" },
      ],
      dewormings: [
        { kind: "Pulgas y garrapatas", product: "Pastilla mensual", date: addDays(today, -33), nextDate: addDays(today, -3) },
        { kind: "Gusanos (interno)", product: "Comprimido", date: monthsAgo(2), nextDate: addMonths(today, 1) },
      ],
      medications: [
        { medicationName: "Condroprotector", dose: "1 comprimido", frequency: "1 vez al día", startDate: monthsAgo(1), reason: "Articulaciones" },
        { medicationName: "Antiinflamatorio", dose: "Media pastilla", frequency: "1 vez al día", startDate: monthsAgo(1), endDate: addDays(monthsAgo(1), 7), reason: "Dolor de cadera" },
      ],
      measurements: [
        { date: monthsAgo(11), weightKg: 17.2, heightCm: 46 },
        { date: monthsAgo(8), weightKg: 17.8 },
        { date: monthsAgo(6), weightKg: 18.6 },
        { date: monthsAgo(3), weightKg: 19.4 },
        { date: monthsAgo(1), weightKg: 18.9, heightCm: 46 },
      ],
      foods: [
        { product: "Pellet de salmón", kind: "Pellet", gramsPerDay: 260, mealsPerDay: 2, startDate: monthsAgo(11) },
        { product: "Pellet de pollo", kind: "Pellet", gramsPerDay: 280, mealsPerDay: 2, startDate: monthsAgo(30), endDate: monthsAgo(11), notes: "Le daba alergia." },
      ],
      observations: [
        { date: addDays(today, -4), title: "Cojea", detail: "Después de correr en la plaza. Se le pasó en la tarde." },
      ],
    },
  };
}
