/**
 * Fechas de la agenda en hora de Costa Rica (UTC-6, sin horario de verano).
 * Fuente única para /agenda, el bloque "¿Qué hacemos hoy?" y /que-hacer/*.
 * Sin dependencias de servidor: sirve también en el cliente.
 */
type ConFechas = { inicio: string; fin?: string; precioDesde?: string };

const DIA_MS = 86400000;

/** Día calendario (YYYY-MM-DD) de una fecha en hora de Costa Rica. */
export function diaCR(iso: string | number | Date): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Costa_Rica",
  }).format(d);
}

/** ¿El evento cae (o sigue en curso) en algún día del rango, ambos incluidos? */
export function abarca(e: ConFechas, desde: string, hasta: string): boolean {
  if (!e.inicio) return false;
  const ini = diaCR(e.inicio);
  const fin = e.fin ? diaCR(e.fin) : ini;
  return ini <= hasta && fin >= desde;
}

/** Viernes a domingo de la semana en curso. Si ya empezó, desde hoy: lo que
 *  pasó el viernes no le sirve a quien busca plan el domingo. */
export function rangoFinde(ahora = new Date()): { desde: string; hasta: string } {
  const dowCR = new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    timeZone: "America/Costa_Rica",
  }).format(ahora);
  const indice: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };
  const dow = indice[dowCR] ?? 1;
  const viernes = diaCR(ahora.getTime() + (5 - dow) * DIA_MS);
  const domingo = diaCR(ahora.getTime() + (7 - dow) * DIA_MS);
  const hoy = diaCR(ahora);
  return { desde: viernes > hoy ? viernes : hoy, hasta: domingo };
}

export function esGratis(e: ConFechas): boolean {
  return /gratis|gratuit|entrada libre/i.test(e.precioDesde ?? "");
}

/** Ya empezó un día anterior y todavía no termina (ferias, exposiciones). */
export function enCurso(e: ConFechas, ahora = new Date()): boolean {
  return Boolean(
    e.inicio && e.fin && diaCR(e.inicio) < diaCR(ahora) && new Date(e.fin) >= ahora
  );
}

export type Rango = "hoy" | "manana" | "finde" | "gratis";

export function filtrarRango<T extends ConFechas>(
  items: T[],
  rango: Rango,
  ahora = new Date()
): T[] {
  if (rango === "gratis") return items.filter(esGratis);
  if (rango === "finde") {
    const { desde, hasta } = rangoFinde(ahora);
    return items.filter((e) => abarca(e, desde, hasta));
  }
  const dia = diaCR(ahora.getTime() + (rango === "manana" ? DIA_MS : 0));
  return items.filter((e) => abarca(e, dia, dia));
}
