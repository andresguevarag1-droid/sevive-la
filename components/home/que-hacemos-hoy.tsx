"use client";

/**
 * "¿Qué hacemos hoy?" — la respuesta a la pregunta con la que llega la
 * gente, arriba del todo en la portada: cuándo (a un toque) y los planes
 * que siguen. El servidor manda las listas ya filtradas; aquí solo se
 * cambia de pestaña. Las pestañas sin planes no se muestran.
 */
import { useState } from "react";
import Link from "next/link";
import type { Rango } from "@/lib/agenda-fechas";
import type { VerticalSlug } from "@/lib/site";
import { verticalColor } from "@/lib/content";
import { ArrowRightIcon } from "@/components/icons";
import { track } from "@/lib/analytics/track";

export type PlanCorto = {
  id: string;
  titulo: string;
  cuando: string;
  lugar?: string;
  precio?: string;
  vertical: VerticalSlug;
  href: string;
};

export type GrupoPlanes = {
  clave: Rango | "proximos";
  etiqueta: string;
  /** Lista completa de ese rango. */
  href: string;
  planes: PlanCorto[];
};

export function QueHacemosHoy({
  grupos,
  as: Titulo = "h2",
}: {
  grupos: GrupoPlanes[];
  as?: "h1" | "h2";
}) {
  // Si hoy hay oferta de verdad, se abre en "Hoy"; si no, en "Próximos",
  // que recibe mejor que una lista de un solo plan.
  const [clave, setClave] = useState(
    (grupos.find((g) => g.clave === "hoy" && g.planes.length >= 3) ?? grupos[0])?.clave
  );
  const actual = grupos.find((g) => g.clave === clave) ?? grupos[0];
  if (!actual) return null;

  return (
    <section aria-labelledby="que-hacemos" className="mx-auto max-w-6xl px-4 pb-4 pt-5 md:pb-6 md:pt-8">
      <div className="flex items-baseline justify-between gap-4">
        <Titulo id="que-hacemos" className="headline text-[clamp(1.6rem,5vw,2.4rem)] leading-tight">
          ¿Qué hacemos?
        </Titulo>
        <Link
          href="/agenda"
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-brand"
          onClick={() => track("recirc_click", { module: "home_que_hacemos_todo", href: "/agenda" })}
        >
          Toda la agenda
          <ArrowRightIcon width={16} height={16} />
        </Link>
      </div>

      {grupos.length > 1 ? (
        <div role="group" aria-label="Cuándo" className="rail -mx-4 mt-1 px-4 md:mx-0 md:px-0" style={{ gap: "0.5rem" }}>
          {grupos.map((g) => {
            const activo = g.clave === actual.clave;
            return (
              <button
                key={g.clave}
                type="button"
                aria-pressed={activo}
                onClick={() => {
                  setClave(g.clave);
                  track("home_filtro", { rango: g.clave });
                }}
                className="pressable min-h-11 shrink-0 rounded-full border px-4 text-sm font-semibold"
                style={
                  activo
                    ? { background: "var(--color-ink)", borderColor: "var(--color-ink)", color: "var(--color-paper)" }
                    : { borderColor: "var(--color-rule)", color: "var(--color-ink)" }
                }
              >
                {g.etiqueta}
              </button>
            );
          })}
        </div>
      ) : null}

      <ul aria-live="polite" className="rail -mx-4 mt-3 px-4 pb-3 md:mx-0 md:px-0" style={{ gap: "0.75rem" }}>
        {actual.planes.map((p) => (
          <li key={p.id} className="w-[252px] shrink-0 md:w-[270px]">
            <Link
              href={p.href}
              onClick={() =>
                track("recirc_click", { module: "home_que_hacemos", href: p.href, rango: actual.clave })
              }
              className="card pressable flex h-full min-h-[148px] flex-col p-4"
              style={{ borderTop: `4px solid ${verticalColor(p.vertical)}` }}
            >
              <span className="tnum text-sm font-bold text-brand">{p.cuando}</span>
              <span className="clamp-2 mt-1.5 text-[17px] font-bold leading-snug tracking-tight text-ink">
                {p.titulo}
              </span>
              <span className="mt-auto pt-2 text-[13px] leading-snug text-muted">
                {p.lugar ? <span className="clamp-2 block">{p.lugar}</span> : null}
                {p.precio ? <span className="clamp-2 block font-semibold text-ink">{p.precio}</span> : null}
              </span>
            </Link>
          </li>
        ))}
        {actual.clave !== "proximos" ? (
          <li className="flex w-32 shrink-0 items-stretch">
            <Link
              href={actual.href}
              className="pressable flex w-full items-center justify-center gap-1.5 rounded-[var(--radius-lg)] border border-rule px-3 text-center text-sm font-semibold text-brand"
            >
              Ver todos
              <ArrowRightIcon width={16} height={16} />
            </Link>
          </li>
        ) : null}
      </ul>
    </section>
  );
}
