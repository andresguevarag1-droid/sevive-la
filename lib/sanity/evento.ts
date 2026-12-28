/**
 * Capa de datos del detalle de evento (/agenda/[slug]).
 * Devuelve null si no existe o Sanity falla (→ 404 en la página).
 */
import "server-only";
import type { PortableTextBlock } from "@portabletext/types";
import { client } from "@/sanity/lib/client";
import { sanityConfigured } from "@/sanity/env";
import { urlForImage } from "@/sanity/lib/image";
import type { VerticalSlug } from "@/lib/site";
import type { SanityImage } from "@/lib/sanity/queries";

export type EventoDetalle = {
  id: string;
  title: string;
  slug: string;
  vertical: VerticalSlug;
  inicio: string;
  fin?: string;
  horaPorConfirmar?: boolean;
  lugar?: string;
  /** ISO de país (default CR). */
  pais?: string;
  descripcion?: string;
  cuerpo?: PortableTextBlock[];
  imagen?: string;
  imagenAlt?: string;
  enlace?: string;
  precioDesde?: string;
  organizador?: string;
  artista?: string;
  mapaUrl?: string;
};

type RawEventoDetalle = {
  _id: string;
  title: string;
  slug: string;
  vertical: VerticalSlug;
  inicio: string;
  fin?: string;
  horaPorConfirmar?: boolean;
  lugar?: string;
  pais?: string;
  descripcion?: string;
  cuerpo?: PortableTextBlock[];
  imagen?: (SanityImage & { alt?: string }) | null;
  enlace?: string;
  precioDesde?: string;
  organizador?: string;
  artista?: string;
  mapaUrl?: string;
};

export async function getEvento(slug: string): Promise<EventoDetalle | null> {
  if (!sanityConfigured) return null;
  try {
    const raw = await client.fetch<RawEventoDetalle | null>(
      /* groq */ `*[_type == "evento" && slug.current == $slug][0]{
        _id, title, "slug": slug.current, vertical, inicio, fin, horaPorConfirmar,
        lugar, pais, descripcion, cuerpo, imagen{ asset, "alt": alt },
        enlace, precioDesde, organizador, artista, mapaUrl
      }`,
      { slug },
      { next: { revalidate: 300 } }
    );
    if (!raw) return null;
    return {
      id: raw._id,
      title: raw.title,
      slug: raw.slug,
      vertical: raw.vertical,
      inicio: raw.inicio,
      fin: raw.fin,
      horaPorConfirmar: raw.horaPorConfirmar,
      lugar: raw.lugar,
      pais: raw.pais,
      descripcion: raw.descripcion,
      cuerpo: raw.cuerpo,
      imagen: urlForImage(raw.imagen, 1400),
      imagenAlt: raw.imagen?.alt || raw.title,
      enlace: raw.enlace,
      precioDesde: raw.precioDesde,
      organizador: raw.organizador,
      artista: raw.artista,
      mapaUrl: raw.mapaUrl,
    };
  } catch (err) {
    console.error(`[sanity] evento "${slug}" falló:`, err);
    return null;
  }
}
