import { defineField, defineType } from "sanity";

/**
 * Temporada del show. Ordena /capitulos y anuncia el estreno: mientras la
 * fecha no llegue (o falte), la página muestra "Temporada N, muy pronto" y
 * captura correos. Los capítulos nuevos entran solos a la temporada que
 * esté al aire.
 */
export const temporada = defineType({
  name: "temporada",
  title: "Temporada del show",
  type: "document",
  fields: [
    defineField({
      name: "numero",
      title: "Número de temporada",
      type: "number",
      validation: (rule) => rule.required().integer().min(1).max(50),
    }),
    defineField({
      name: "estreno",
      title: "Fecha y hora de estreno",
      type: "datetime",
      description:
        "Dejala vacía si todavía no hay fecha oficial: el sitio muestra el texto de abajo.",
    }),
    defineField({
      name: "estrenoTexto",
      title: "Texto mientras no hay fecha",
      type: "string",
      description: 'Ej. "Enero de 2027".',
      validation: (rule) => rule.max(40),
    }),
    defineField({
      name: "descripcion",
      title: "De qué va esta temporada (opcional)",
      type: "text",
      rows: 3,
      validation: (rule) => rule.max(300),
    }),
    defineField({
      name: "horario",
      title: "Dónde y cuándo se ve (opcional)",
      type: "string",
      description: 'Ej. "Viernes 5:00 p. m. por ¡OPA! Canal 38".',
      validation: (rule) => rule.max(120),
    }),
    defineField({
      name: "trailerUrl",
      title: "Tráiler en YouTube (opcional)",
      type: "url",
    }),
  ],
  orderings: [
    { title: "Más reciente primero", name: "numeroDesc", by: [{ field: "numero", direction: "desc" }] },
  ],
  preview: {
    select: { numero: "numero", estreno: "estreno", texto: "estrenoTexto" },
    prepare({ numero, estreno, texto }) {
      return {
        title: `Temporada ${numero ?? "?"}`,
        subtitle: estreno
          ? `Estreno: ${new Date(estreno).toLocaleDateString("es-CR", { day: "numeric", month: "long", year: "numeric" })}`
          : (texto ?? "Sin fecha"),
      };
    },
  },
});
