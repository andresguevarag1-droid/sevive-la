/**
 * Esquema Zod (v4) de "Publicá tu evento": el servidor SIEMPRE re-valida.
 */
import { z } from "zod";
import { utmSchema } from "@/lib/validation/utm";

const urlHttp = z
  .string()
  .trim()
  .max(500)
  .refine((v) => /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v), "Pegá el enlace completo, con https://")
  .optional()
  .or(z.literal(""));

export const publicarEventoSchema = z
  .object({
    titulo: z.string().trim().min(4, "Contanos el nombre del evento.").max(140),
    vertical: z.enum(
      ["entretenimiento", "cultura", "experiencias", "ocio", "estilo-de-vida"],
      "Elegí una categoría."
    ),
    fecha: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Elegí la fecha del evento."),
    hora: z.string().regex(/^\d{2}:\d{2}$/).optional().or(z.literal("")),
    fechaFin: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal("")),
    lugar: z.string().trim().min(3, "Contanos dónde es.").max(140),
    precio: z.string().trim().max(80).optional().or(z.literal("")),
    descripcion: z
      .string()
      .trim()
      .min(20, "Contanos un poco más: qué es y para quién (mínimo 20 letras).")
      .max(800),
    enlace: urlHttp,
    arte: urlHttp,
    organizador: z.string().trim().min(2, "¿Quién organiza?").max(120),
    contacto: z.string().trim().min(2, "Contanos tu nombre.").max(80),
    email: z.string().trim().toLowerCase().max(254).pipe(z.email("Escribí un correo válido.")),
    telefono: z
      .string()
      .trim()
      .regex(/^[+]?[\d\s-]{8,20}$/, "Escribí un teléfono válido.")
      .optional()
      .or(z.literal("")),
    consent: z.literal(true, "Necesitamos tu consentimiento para contactarte."),
    turnstileToken: z.string().optional(),
    website: z.literal("").optional(),
    utm: utmSchema,
  })
  .refine((d) => !d.fechaFin || d.fechaFin >= d.fecha, {
    message: "La fecha final no puede ser antes del inicio.",
    path: ["fechaFin"],
  });
