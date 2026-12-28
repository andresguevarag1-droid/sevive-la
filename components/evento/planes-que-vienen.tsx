/**
 * "Planes que vienen" — cierre de eventos y crónicas: tres planes FUTUROS
 * para que nadie que llega de Google se quede sin a dónde seguir. Prioridad:
 * misma sección, luego mismo lugar, luego los más próximos.
 */
import Link from "next/link";
import { getEventosProximos, type EventoAgenda } from "@/lib/sanity/listados";
import type { VerticalSlug } from "@/lib/site";
import { enCurso } from "@/lib/agenda-fechas";
import { fmtEvento, fmtHasta } from "@/lib/sanity/queries";
import { WeekIndex } from "@/components/week-index";
import { TrackClicks } from "@/components/track-clicks";

/** Primer tramo del lugar ("Parque Viva, La Guácima" → "parque viva"). */
const sede = (lugar?: string) => lugar?.split(",")[0].trim().toLowerCase() || null;

export async function PlanesQueVienen({
  vertical,
  lugar,
  excluirSlugs = [],
  modulo,
  cantidad = 3,
}: {
  vertical: VerticalSlug;
  lugar?: string;
  excluirSlugs?: string[];
  /** Identificador estable para medir (ej. "evento_planes_que_vienen"). */
  modulo: string;
  cantidad?: number;
}) {
  const eventos = await getEventosProximos();
  const fuera = new Set(excluirSlugs.map((s) => `/agenda/${s}`));
  const miSede = sede(lugar);
  const puntos = (e: EventoAgenda) =>
    (e.vertical === vertical ? 2 : 0) + (miSede && sede(e.lugarNombre) === miSede ? 1 : 0);

  const items = eventos
    .filter((e) => e.href && e.inicio && !fuera.has(e.href))
    // sort estable: a igual puntaje se respeta el orden por fecha.
    .sort((a, b) => puntos(b) - puntos(a))
    .slice(0, cantidad)
    .sort((a, b) => a.inicio.localeCompare(b.inicio))
    .map((e) => ({
      ...e,
      title: e.lugarNombre ? `${e.title}, ${e.lugarNombre}` : e.title,
      meta: enCurso(e) && e.fin ? fmtHasta(e.fin) : fmtEvento(e.inicio, Boolean(e.hora)),
    }));
  if (items.length === 0) return null;

  return (
    <TrackClicks module={modulo}>
      <section className="mt-10">
        <div className="flex items-center gap-3 border-b border-ink">
          <h2 className="label text-ink">Planes que vienen</h2>
          <Link
            href="/agenda"
            className="ml-auto inline-flex min-h-11 items-center text-[13px] font-semibold text-brand"
          >
            Toda la agenda
          </Link>
        </div>
        <WeekIndex items={items} />
      </section>
    </TrackClicks>
  );
}
