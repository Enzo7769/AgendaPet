// Única fuente de verdad de la aplicación: qué datos tiene un perro y qué tipos de
// registro existen. De aquí salen las tablas, las validaciones y los formularios.
// Para agregar un tipo de registro nuevo basta con sumar una definición a la lista.
//
// Opciones de cada campo:
//   shortLabel nombre corto para mostrar el dato ya guardado
//   required   obligatorio
//   optional   se muestra dentro de "Agregar más detalles"
//   notFuture  la fecha no puede ser posterior a hoy
//   after      la fecha debe ser igual o posterior a la de ese otro campo
//   shortcuts  botones rápidos que calculan la fecha en meses desde otro campo

const attachmentsField = {
  name: "attachments", label: "Fotos o PDF", type: "files",
  hint: "Recetas, resultados, radiografías. Hasta 6 archivos.",
};

const costField = { name: "cost", label: "¿Cuánto costó?", shortLabel: "Costo", type: "money", minimum: 0, maximum: 100_000_000, optional: true };
const notesField = { name: "notes", label: "Notas", type: "textarea", optional: true };

const nextDateField = (label) => ({
  name: "nextDate", label, shortLabel: "Próxima", type: "date", after: "date",
  hint: "Aparecerá en tu agenda.",
  shortcuts: { from: "date", months: [1, 3, 6, 12] },
});

export const petDefinition = {
  table: "pets",
  fields: [
    { name: "name", label: "Nombre", type: "text", required: true, maximumLength: 40, placeholder: "¿Cómo se llama?" },
    { name: "birthDate", label: "Fecha de nacimiento", type: "date", notFuture: true, hint: "Si no la sabes, pon una aproximada." },
    { name: "sex", label: "Sexo", type: "choice", options: ["Macho", "Hembra"] },
    { name: "breed", label: "Raza", type: "suggest", maximumLength: 60, options: ["Mestizo", "Poodle", "Labrador", "Pastor alemán", "Yorkshire", "Dachshund"] },
    { name: "collarColor", label: "Color de su collar", type: "collar", hint: "Así lo reconoces rápido en la página." },
    { name: "allergies", label: "Alergias", type: "textarea", hint: "Se destacan siempre en su ficha." },
    { name: "conditions", label: "Enfermedades o condiciones", type: "textarea" },
    { name: "sterilized", label: "¿Está esterilizado?", type: "choice", options: ["Sí", "No", "No sé"], optional: true },
    { name: "coat", label: "Color del pelaje", type: "text", optional: true, maximumLength: 60 },
    { name: "microchip", label: "Número de microchip", type: "text", optional: true, maximumLength: 30, inputMode: "numeric" },
    { name: "bloodType", label: "Grupo sanguíneo", type: "text", optional: true, maximumLength: 30, placeholder: "Ej: DEA 1 positivo" },
    { name: "vetName", label: "Veterinario de cabecera", type: "text", optional: true },
    { name: "vetPhone", label: "Teléfono del veterinario", type: "phone", optional: true, maximumLength: 30 },
    { name: "emergencyPhone", label: "Teléfono de urgencia veterinaria", type: "phone", optional: true, maximumLength: 30 },
    { name: "notes", label: "Otros datos", type: "textarea", optional: true, placeholder: "Seguro, carácter, miedos, lo que quieras recordar" },
    { name: "photoFileId", label: "Foto", type: "photo" },
  ],
};

export const recordDefinitions = [
  {
    type: "visits", slug: "visitas", icon: "stethoscope",
    title: "Visitas al veterinario", singular: "Visita al veterinario",
    addLabel: "Anotar visita", emptyText: "Anota cuándo fue al veterinario, por qué y qué le dijeron.",
    dateField: "date", titleField: "reason",
    fields: [
      { name: "date", label: "¿Qué día fue?", type: "date", required: true, notFuture: true, defaultValue: "today" },
      { name: "reason", label: "¿Por qué fue?", type: "suggest", required: true, options: ["Control", "Vómitos o diarrea", "Piel u oídos", "Cojera", "Urgencia"], placeholder: "Motivo de la visita" },
      { name: "diagnosis", label: "¿Qué dijo el veterinario?", shortLabel: "Diagnóstico", type: "textarea", placeholder: "Diagnóstico o explicación" },
      { name: "treatment", label: "¿Qué indicó?", shortLabel: "Indicaciones", type: "textarea", placeholder: "Tratamiento, reposo, dieta" },
      attachmentsField,
      { name: "clinic", label: "Clínica", type: "text", optional: true },
      { name: "veterinarian", label: "Nombre del veterinario", type: "text", optional: true },
      costField, notesField,
    ],
  },
  {
    type: "exams", slug: "examenes", icon: "scan",
    title: "Exámenes", singular: "Examen",
    addLabel: "Anotar examen", emptyText: "Guarda los exámenes que le pidan, cuándo le tocan y sus resultados.",
    dateField: "requestedDate", titleField: "examType",
    fields: [
      { name: "examType", label: "¿Qué examen es?", type: "select", required: true, options: ["Examen de sangre", "Radiografía", "Ecografía", "Examen de orina", "Examen de deposiciones", "Ecocardiograma", "Electrocardiograma", "Endoscopía", "Scanner (TAC)", "Resonancia magnética", "Citología o biopsia", "Test rápido", "Otro examen"] },
      { name: "detail", label: "¿Qué parte o qué se busca?", type: "text", placeholder: "Ej: cadera, perfil bioquímico" },
      { name: "requestedDate", label: "¿Cuándo lo pidieron?", type: "date", required: true, notFuture: true, defaultValue: "today" },
      { name: "scheduledAt", label: "¿Cuándo le toca?", shortLabel: "Hora agendada", type: "datetime", hint: "Déjalo vacío si aún no pides hora. Aparecerá en tu agenda." },
      { name: "performedDate", label: "¿Ya se lo hizo? ¿Qué día?", shortLabel: "Se lo hizo", type: "date", notFuture: true },
      { name: "resultLevel", label: "¿Cómo salió?", type: "choice", options: ["Normal", "Hay que controlar", "Alterado"] },
      { name: "result", label: "Resultado", type: "textarea", placeholder: "Lo que dice el informe o lo que te explicaron" },
      attachmentsField,
      { name: "preparation", label: "Preparación", type: "text", optional: true, placeholder: "Ej: ayuno de 8 horas" },
      { name: "place", label: "Lugar", type: "text", optional: true },
      costField, notesField,
    ],
  },
  {
    type: "appointments", slug: "citas", icon: "calendar",
    title: "Citas", singular: "Cita",
    addLabel: "Agendar cita", emptyText: "Agenda su próxima hora y pásala al calendario de tu teléfono.",
    dateField: "scheduledAt", titleField: "appointmentType",
    fields: [
      { name: "appointmentType", label: "¿Para qué es?", type: "suggest", required: true, options: ["Control", "Vacuna", "Cirugía", "Peluquería", "Dentista", "Especialista"] },
      { name: "scheduledAt", label: "¿Cuándo?", type: "datetime", required: true },
      { name: "place", label: "Lugar", type: "text", placeholder: "Clínica o dirección" },
      { name: "phone", label: "Teléfono", type: "phone", optional: true, maximumLength: 30 },
      { name: "completed", label: "Ya fue a esta cita", type: "boolean", editOnly: true },
      { ...notesField, optional: false, placeholder: "Qué llevar o qué preguntar" },
    ],
  },
  {
    type: "vaccines", slug: "vacunas", icon: "syringe",
    title: "Vacunas", singular: "Vacuna",
    addLabel: "Anotar vacuna", emptyText: "Pasa aquí su carnet de vacunas y te mostraremos cuál toca.",
    dateField: "date", titleField: "vaccineName",
    fields: [
      { name: "vaccineName", label: "¿Qué vacuna?", type: "suggest", required: true, options: ["Antirrábica", "Séxtuple", "Óctuple", "Tos de las perreras", "Leptospirosis"] },
      { name: "date", label: "¿Cuándo se la pusieron?", type: "date", required: true, notFuture: true, defaultValue: "today" },
      nextDateField("¿Cuándo toca la próxima?"),
      attachmentsField,
      { name: "brand", label: "Marca o laboratorio", type: "text", optional: true },
      { name: "batch", label: "Número de serie o lote", type: "text", optional: true },
      { name: "clinic", label: "Clínica", type: "text", optional: true },
      costField, notesField,
    ],
  },
  {
    type: "dewormings", slug: "antiparasitarios", icon: "bug",
    title: "Antiparasitarios", singular: "Antiparasitario",
    addLabel: "Anotar antiparasitario", emptyText: "Lleva el control de pastillas, pipetas y collares contra pulgas, garrapatas y gusanos.",
    dateField: "date", titleField: "product",
    fields: [
      { name: "kind", label: "¿Contra qué?", shortLabel: "Contra", type: "choice", required: true, options: ["Pulgas y garrapatas", "Gusanos (interno)", "Ambos"] },
      { name: "product", label: "Producto", type: "text", required: true, placeholder: "Nombre de la pastilla, pipeta o collar" },
      { name: "date", label: "¿Cuándo se lo diste?", type: "date", required: true, notFuture: true, defaultValue: "today" },
      nextDateField("¿Cuándo toca el próximo?"),
      costField, notesField,
    ],
  },
  {
    type: "medications", slug: "remedios", icon: "pill",
    title: "Remedios", singular: "Remedio",
    addLabel: "Anotar remedio", emptyText: "Anota qué está tomando, cuánto y hasta cuándo.",
    dateField: "startDate", titleField: "medicationName",
    fields: [
      { name: "medicationName", label: "Remedio", type: "text", required: true, placeholder: "Nombre como sale en la receta" },
      { name: "dose", label: "¿Cuánto se le da?", shortLabel: "Dosis", type: "text", required: true, placeholder: "Ej: media pastilla de 50 mg" },
      { name: "frequency", label: "¿Cada cuánto?", shortLabel: "Frecuencia", type: "suggest", required: true, options: ["Cada 8 horas", "Cada 12 horas", "1 vez al día", "Día por medio"] },
      { name: "startDate", label: "Desde", type: "date", required: true, defaultValue: "today" },
      { name: "endDate", label: "Hasta", type: "date", after: "startDate", hint: "Déjalo vacío si es permanente." },
      { name: "reason", label: "¿Para qué es?", shortLabel: "Motivo", type: "text", optional: true },
      attachmentsField, notesField,
    ],
  },
  {
    type: "measurements", slug: "peso", icon: "scale",
    title: "Peso y estatura", singular: "Peso y estatura",
    addLabel: "Anotar peso", emptyText: "Pésalo de vez en cuando para ver cómo va cambiando.",
    dateField: "date", titleField: "weightKg",
    requireOneOf: { fields: ["weightKg", "heightCm"], message: "Anota el peso o la estatura." },
    fields: [
      { name: "date", label: "¿Qué día?", type: "date", required: true, notFuture: true, defaultValue: "today" },
      { name: "weightKg", label: "Peso", type: "number", unit: "kg", minimum: 0.1, maximum: 150, decimals: 2 },
      { name: "heightCm", label: "Estatura", type: "number", unit: "cm", minimum: 3, maximum: 130, decimals: 1, hint: "Desde el suelo hasta los hombros, parado." },
      { ...notesField, optional: false },
    ],
  },
  {
    type: "foods", slug: "comida", icon: "bowl",
    title: "Comida", singular: "Comida",
    addLabel: "Anotar comida", emptyText: "Anota qué come y cuánto. Sirve mucho si le cae mal algo.",
    dateField: "startDate", titleField: "product",
    fields: [
      { name: "product", label: "¿Qué come?", type: "text", required: true, placeholder: "Marca y sabor" },
      { name: "kind", label: "Tipo", type: "choice", options: ["Pellet", "Húmeda", "Casera", "Medicada"] },
      { name: "gramsPerDay", label: "Cantidad al día", type: "number", unit: "gramos", minimum: 1, maximum: 5000, decimals: 0 },
      { name: "mealsPerDay", label: "Veces al día", type: "number", unit: "comidas", minimum: 1, maximum: 12, decimals: 0 },
      { name: "startDate", label: "La come desde", type: "date", required: true, notFuture: true, defaultValue: "today" },
      { name: "endDate", label: "La dejó de comer", shortLabel: "Hasta", type: "date", after: "startDate", optional: true },
      costField, notesField,
    ],
  },
  {
    type: "observations", slug: "observaciones", icon: "note",
    title: "Síntomas y observaciones", singular: "Observación",
    addLabel: "Anotar síntoma", emptyText: "Anota cualquier cosa rara para contársela al veterinario.",
    dateField: "date", titleField: "title",
    fields: [
      { name: "date", label: "¿Qué día?", type: "date", required: true, notFuture: true, defaultValue: "today" },
      { name: "title", label: "¿Qué notaste?", type: "suggest", required: true, options: ["No quiso comer", "Vómito", "Diarrea", "Se rasca mucho", "Decaído", "Cojea"] },
      { name: "detail", label: "Cuéntalo con más detalle", shortLabel: "Detalle", type: "textarea", placeholder: "Cuántas veces, a qué hora, qué había comido" },
      attachmentsField,
    ],
  },
];

export const recordTypes = recordDefinitions.map((definition) => definition.type);

const definitionByType = new Map(recordDefinitions.map((definition) => [definition.type, definition]));

export const getRecordDefinition = (recordType) => definitionByType.get(recordType);
export const findDefinitionBySlug = (slug) => recordDefinitions.find((definition) => definition.slug === slug);

export const collarColors = ["azul", "amarillo", "rojo", "verde", "morado", "naranjo"];
