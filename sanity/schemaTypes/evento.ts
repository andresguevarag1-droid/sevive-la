import { defineField, defineType } from "sanity";
import { verticalField } from "@/sanity/lib/verticals";

/**
 * Evento / Agenda (equipo de ediciones y redes).
 * Alimenta la sección "Esta semana" del home, ordenada por fecha de inicio.
 */
export const evento = defineType({
  name: "evento",
  title: "Evento / Agenda",
  type: "document",
  fields: [
    defineField({
      name: "title",
      title: "Título",
      type: "string",
      validation: (rule) => rule.required().max(140),
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      options: { source: "title", maxLength: 96 },
      description: "La página del evento queda en /agenda/<slug>.",
      validation: (rule) => rule.required(),
    }),
    verticalField(),
    defineField({
      name: "inicio",
      title: "Fecha y hora de inicio",
      type: "datetime",
      options: { timeStep: 15 },
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "fin",
      title: "Fin (opcional)",
      type: "datetime",
      description: "Para eventos de varios días o con hora de cierre.",
      validation: (rule) =>
        rule.min(rule.valueOfField("inicio")).error("El fin debe ser posterior al inicio."),
    }),
    defineField({
      name: "horaPorConfirmar",
      title: "Hora por confirmar",
      type: "boolean",
      description: "Actívalo si aún no hay hora oficial: el sitio muestra solo la fecha.",
      initialValue: false,
    }),
    defineField({
      name: "lugar",
      title: "Lugar",
      type: "string",
      description: "Nombre del sitio o zona (ej. Anfiteatro Coca-Cola).",
    }),
    defineField({
      name: "pais",
      title: "País",
      type: "string",
      description: "Solo si el evento es fuera de Costa Rica. Alimenta los resultados de Google.",
      options: {
        list: [
          { title: "Costa Rica", value: "CR" },
          { title: "Nicaragua", value: "NI" },
          { title: "Panamá", value: "PA" },
          { title: "Honduras", value: "HN" },
          { title: "El Salvador", value: "SV" },
          { title: "Guatemala", value: "GT" },
          { title: "República Dominicana", value: "DO" },
          { title: "Colombia", value: "CO" },
          { title: "México", value: "MX" },
          { title: "Estados Unidos", value: "US" },
        ],
      },
      initialValue: "CR",
    }),
    defineField({
      name: "descripcion",
      title: "Descripción corta",
      type: "text",
      rows: 3,
      description: "Resumen de una o dos líneas (listados y buscadores).",
    }),
    defineField({
      name: "cuerpo",
      title: "Detalle del evento",
      type: "array",
      of: [{ type: "block" }],
      description: "Descripción larga para la página del evento (opcional).",
    }),
    defineField({
      name: "imagen",
      title: "Imagen",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({ name: "alt", title: "Texto alternativo", type: "string" }),
      ],
      validation: (rule) =>
        rule.custom((img?: { asset?: unknown; alt?: string }) =>
          img?.asset && !img.alt
            ? "Agregá el texto alternativo de la imagen (accesibilidad y SEO)."
            : true
        ).warning(),
    }),
    defineField({
      name: "enlace",
      title: "Enlace de entradas / info",
      type: "url",
      description: 'Alimenta el botón "Comprar entradas" de la página del evento.',
    }),
    defineField({
      name: "precioDesde",
      title: "Precio desde (opcional)",
      type: "string",
      description: 'Ej. "Desde ₡25.000". Dejar vacío si no hay dato oficial.',
    }),
    defineField({
      name: "organizador",
      title: "Organizador (opcional)",
      type: "string",
    }),
    defineField({
      name: "artista",
      title: "Artista / elenco (opcional)",
      type: "string",
      description:
        'Quién se presenta (ej. "Ricardo Arjona"). Alimenta los resultados enriquecidos de Google.',
    }),
    defineField({
      name: "mapaUrl",
      title: "Enlace a Google Maps (opcional)",
      type: "url",
    }),
  ],
  orderings: [
    {
      title: "Próximos primero",
      name: "inicioAsc",
      by: [{ field: "inicio", direction: "asc" }],
    },
    {
      title: "Más recientes primero",
      name: "inicioDesc",
      by: [{ field: "inicio", direction: "desc" }],
    },
  ],
  preview: {
    select: { title: "title", lugar: "lugar", inicio: "inicio", media: "imagen" },
    prepare({ title, lugar, inicio, media }) {
      const d = inicio ? new Date(inicio) : null;
      const hoy = new Date().toDateString();
      const esHoy = d && d.toDateString() === hoy;
      const pasado = d && !esHoy && d.getTime() < Date.now();
      const estado = esHoy ? "🔴 HOY" : pasado ? "✔ Pasado" : "📅 Próximo";
      const dia = d
        ? d.toLocaleDateString("es-CR", { weekday: "short", day: "numeric", month: "short" })
        : "sin fecha";
      return {
        title,
        subtitle: [estado, dia, lugar].filter(Boolean).join(" · "),
        media,
      };
    },
  },
});
