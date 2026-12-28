/**
 * Arma los grupos del bloque "¿Qué hacemos?" de la portada a partir de la
 * agenda. Solo devuelve rangos con planes; "Próximos" abre
 * siempre la fila, para que nunca quede en un callejón sin salida.
 */
import { enCurso, filtrarRango, type Rango } from "@/lib/agenda-fechas";
import { fmtEvento, fmtHasta } from "@/lib/sanity/queries";
import type { EventoAgenda } from "@/lib/sanity/listados";
import type { GrupoPlanes, PlanCorto } from "@/components/home/que-hacemos-hoy";

const POR_GRUPO = 6;

const RANGOS: { clave: Rango; etiqueta: string; href: string }[] = [
  { clave: "hoy", etiqueta: "Hoy", href: "/que-hacer/hoy" },
  { clave: "manana", etiqueta: "Mañana", href: "/agenda" },
  { clave: "finde", etiqueta: "Fin de semana", href: "/que-hacer/este-fin-de-semana" },
  { clave: "gratis", etiqueta: "Gratis", href: "/que-hacer/gratis" },
];

function aPlan(e: EventoAgenda): PlanCorto {
  return {
    id: e.id,
    titulo: e.title,
    cuando: enCurso(e) && e.fin ? fmtHasta(e.fin) : fmtEvento(e.inicio, Boolean(e.hora)),
    lugar: e.lugarNombre,
    precio: e.precioDesde,
    vertical: e.vertical,
    href: e.href!,
  };
}

export function gruposDePlanes(eventos: EventoAgenda[]): GrupoPlanes[] {
  const validos = eventos.filter((e) => e.href && e.inicio);
  if (validos.length === 0) return [];
  const grupos: GrupoPlanes[] = RANGOS.map((r) => ({
    ...r,
    planes: filtrarRango(validos, r.clave).slice(0, POR_GRUPO).map(aPlan),
  })).filter((g) => g.planes.length > 0);
  grupos.unshift({
    clave: "proximos",
    etiqueta: "Próximos",
    href: "/agenda",
    planes: validos.slice(0, POR_GRUPO).map(aPlan),
  });
  return grupos;
}
