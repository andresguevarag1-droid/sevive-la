import { defineField, defineType } from "sanity";
import { verticalField } from "@/sanity/lib/verticals";

/**
 * Campaña — dinámica de alto impacto con hero propio en la home
 * (ej. "Latin Grammys 2026"). El equipo la activa, pausa y edita sin deploy.
 * La captura de datos vive en Supabase (campaign_entries), nunca aquí.
 */
export const campana = defineType({
  name: "campana",
  title: "Campaña (hero de home)",
  type: "document",
  fields: [
    defineField({
      name: "titulo",
      title: "Titular",
      type: "string",
      description: 'Ej. "Ponemos los Latin Grammys a tus pies".',
      validation: (rule) => rule.required().max(90),
    }),
    defineField({
      name: "subtitulo",
      title: "Subtítulo",
      type: "text",
      rows: 2,
      description: 'Ej. "Ganate un viaje a los Latin Grammys 2026 en Las Vegas."',
      validation: (rule) => rule.required().max(160),
    }),
    defineField({
      name: "slug",
      title: "Slug (URL)",
      type: "slug",
      options: { source: "titulo", maxLength: 96 },
      description: "La landing queda en /dinamicas/<slug>.",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "activa",
      title: "Campaña activa",
      type: "boolean",
      description:
        "ENCENDIDA: el hero aparece en la home y el formulario acepta participaciones (dentro de las fechas). APAGADA: todo se oculta al instante.",
      initialValue: false,
    }),
    verticalField(),
    defineField({
      name: "imagenHero",
      title: "Arte de la campaña (flyer)",
      type: "image",
      options: { hotspot: true },
      fields: [
        defineField({ name: "alt", title: "Texto alternativo", type: "string" }),
      ],
      description: "El flyer de la campaña (se muestra junto al texto del hero).",
    }),
    defineField({
      name: "ogImage",
      title: "Imagen para compartir (og:image)",
      type: "image",
      description:
        "Versión horizontal 1200×630 del arte. Es lo que se ve al pegar el link en IG/WhatsApp. Si falta, se usa el arte del flyer.",
      fields: [
        defineField({
          name: "alt",
          title: "Texto alternativo",
          type: "string",
          description: "Describe la imagen (accesibilidad y SEO).",
        }),
      ],
    }),
    defineField({
      name: "coloresFondo",
      title: "Colores del fondo del hero",
      type: "array",
      of: [{ type: "string" }],
      options: { layout: "grid" },
      description:
        "Opcional. 2 a 4 colores HEX (ej. #019793) para el degradado del hero, en orden de arriba hacia abajo. Sirve para diferenciar esta campaña de otras. Si lo dejás vacío, usa el degradado festivo por defecto (naranja→magenta).",
      validation: (rule) =>
        rule.max(4).custom((cols?: string[]) => {
          if (!cols || cols.length === 0) return true;
          if (cols.length < 2) return "Poné al menos 2 colores (o ninguno).";
          return cols.every((c) => /^#([0-9a-fA-F]{6})$/.test(c))
            ? true
            : "Usá HEX de 6 dígitos, ej. #019793";
        }),
    }),
    defineField({
      name: "ctaTexto",
      title: "Texto del botón",
      type: "string",
      initialValue: "Participá gratis",
      validation: (rule) => rule.required().max(40),
    }),
    defineField({
      name: "formTitulo",
      title: "Titular DENTRO del formulario",
      type: "string",
      description:
        'El título que aparece arriba del formulario de captura (distinto del titular del hero). Ej. "Tu chance de llevarte la jacket empieza acá". Si lo dejás vacío, se usa uno genérico.',
      validation: (rule) => rule.max(80),
    }),
    defineField({
      name: "microcopy",
      title: "Letra chica bajo el botón",
      type: "string",
      initialValue: "Válido solo para Costa Rica · Participar no cuesta nada",
      validation: (rule) => rule.max(120),
    }),
    defineField({
      name: "inicia",
      title: "Inicia",
      type: "datetime",
      validation: (rule) => rule.required(),
    }),
    defineField({
      name: "termina",
      title: "Termina",
      type: "datetime",
      validation: (rule) =>
        rule.required().min(rule.valueOfField("inicia")).error("Debe terminar después de iniciar."),
    }),
    defineField({
      name: "premio",
      title: "Premio (una línea)",
      type: "string",
      description: "Se usa en la landing y en la descripción para buscadores.",
      validation: (rule) => rule.required().max(160),
    }),
    defineField({
      name: "patrocinador",
      title: "Marca patrocinadora",
      type: "string",
    }),
    defineField({
      name: "patrocinado",
      title: "Contenido patrocinado",
      type: "boolean",
      description: "Se etiqueta en el sitio si la marca pagó.",
      initialValue: false,
    }),
    defineField({
      name: "referidosActivos",
      title: "Referidos activos",
      type: "boolean",
      description:
        "ENCENDIDO: cada participante recibe un link personal y suma chances por cada amigo que participe con él. La mecánica debe estar descrita en las bases.",
      initialValue: true,
    }),
    defineField({
      name: "chancesMaxPorReferido",
      title: "Tope de chances extra por referidos",
      type: "number",
      description:
        "Máximo de chances bonus que puede acumular una persona (además de su chance base). Tope absoluto: 10, alineado con el sorteo y las bases.",
      initialValue: 10,
      validation: (rule) => rule.min(0).max(10),
    }),
    defineField({
      name: "requisitos",
      title: "Requisitos de elegibilidad (sí/no)",
      type: "array",
      of: [{ type: "string" }],
      options: {
        list: [
          { title: "Mayor de 21 años", value: "over21" },
          { title: "Pasaporte al día", value: "passport" },
          { title: "Visa americana al día", value: "us_visa" },
        ],
        layout: "grid",
      },
      description:
        "Marcá los requisitos que el participante SÍ o SÍ debe cumplir. Dejalo vacío si cualquiera puede participar sin filtros. No se combina con 'Pedir edad exacta'.",
      initialValue: [],
    }),
    defineField({
      name: "pideEdad",
      title: "Pedir edad exacta (en vez de preguntas sí/no)",
      type: "boolean",
      description:
        "ENCENDIDO: el formulario pide la edad en años (número) y exige ser mayor de 18 para poder enviar el formulario. Pensado para concursos formales con sorteo notariado. No se combina con 'Requisitos de elegibilidad'. (El teléfono ya es obligatorio siempre, con o sin esto encendido.)",
      initialValue: false,
    }),
    defineField({
      name: "preguntaInteres",
      title: "Pregunta de selección extra",
      type: "object",
      description:
        'Agrega una pregunta de selección al final del formulario (ej. "Tema favorito de Connecturday"). Dejá el texto vacío para no mostrar ninguna.',
      fields: [
        defineField({ name: "pregunta", title: "Texto de la pregunta", type: "string" }),
        defineField({
          name: "opciones",
          title: "Opciones",
          type: "array",
          of: [{ type: "string" }],
        }),
        defineField({
          name: "obligatoria",
          title: "Obligatoria",
          type: "boolean",
          description: "ENCENDIDO: hay que responderla para poder enviar el formulario.",
          initialValue: false,
        }),
      ],
    }),
    defineField({
      name: "resultado",
      title: "Resultado (al terminar)",
      type: "text",
      rows: 2,
      description:
        'Reemplaza «Pronto anunciamos al ganador» en la página cerrada. Ej. "El sorteo se hizo el 16 de noviembre y el premio ya fue entregado." No pongas el nombre de la persona ganadora sin su autorización.',
      validation: (rule) => rule.max(240),
    }),
    defineField({
      name: "bases",
      title: "Bases y condiciones",
      type: "array",
      of: [{ type: "block" }],
      description:
        "Organizador, premio exacto, requisitos (21+, pasaporte, visa), mecánica, fechas, sorteo y contacto. Se publican en /legal/bases/<slug>.",
      validation: (rule) => rule.required(),
    }),
  ],
  preview: {
    select: { title: "titulo", subtitle: "slug.current", media: "imagenHero", activa: "activa" },
    prepare({ title, subtitle, media, activa }) {
      return {
        title: `${activa ? "🟢" : "⚪"} ${title}`,
        subtitle: `/dinamicas/${subtitle}`,
        media,
      };
    },
  },
});
