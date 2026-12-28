/**
 * Capa de datos de los capítulos del show (/capitulos).
 * Patrón de la casa: si Sanity falla, lista vacía — nada revienta.
 */
import "server-only";
import { client } from "@/sanity/lib/client";
import { sanityConfigured } from "@/sanity/env";
import { extraerYoutubeId } from "@/lib/sanity/transmision";

export type Capitulo = {
  id: string;
  titulo: string;
  youtubeId: string;
  numero?: number;
  temporada: number;
  fecha: string;
  descripcion?: string;
};

type RawCapitulo = {
  _id: string;
  titulo?: string;
  youtubeUrl?: string;
  numero?: number;
  temporada?: number;
  fecha?: string;
  descripcion?: string;
};

export async function getCapitulos(): Promise<Capitulo[]> {
  if (!sanityConfigured) return [];
  try {
    const raw = await client.fetch<RawCapitulo[]>(
      /* groq */ `*[_type == "capitulo" && defined(youtubeUrl)] | order(fecha desc)[0...200]{
        _id, titulo, youtubeUrl, numero, temporada, fecha, descripcion
      }`,
      {},
      { next: { revalidate: 300 } }
    );
    return (raw ?? [])
      .map((c) => ({
        id: c._id,
        titulo: c.titulo ?? "Capítulo de SeViveLa",
        youtubeId: extraerYoutubeId(c.youtubeUrl) ?? "",
        numero: c.numero,
        temporada: c.temporada ?? 1,
        fecha: c.fecha ?? "",
        descripcion: c.descripcion,
      }))
      .filter((c) => c.youtubeId);
  } catch (err) {
    console.error("[sanity] capítulos fallaron:", err);
    return [];
  }
}

export type Temporada = {
  numero: number;
  estreno?: string;
  estrenoTexto?: string;
  descripcion?: string;
  horario?: string;
  trailerYoutubeId?: string;
};

/** La temporada más nueva declarada en el Studio (null si no hay ninguna). */
export async function getTemporadaActual(): Promise<Temporada | null> {
  if (!sanityConfigured) return null;
  try {
    const raw = await client.fetch<
      (Omit<Temporada, "trailerYoutubeId"> & { trailerUrl?: string }) | null
    >(
      /* groq */ `*[_type == "temporada" && defined(numero)] | order(numero desc)[0]{
        numero, estreno, estrenoTexto, descripcion, horario, trailerUrl
      }`,
      {},
      { next: { revalidate: 300 } }
    );
    if (!raw) return null;
    const { trailerUrl, ...t } = raw;
    return { ...t, trailerYoutubeId: extraerYoutubeId(trailerUrl) ?? undefined };
  } catch (err) {
    console.error("[sanity] temporada falló:", err);
    return null;
  }
}

/** ¿Todavía no se estrena? Sin fecha oficial cuenta como "muy pronto". */
export function porEstrenar(t: Temporada, ahora = new Date()): boolean {
  return !t.estreno || new Date(t.estreno) > ahora;
}
