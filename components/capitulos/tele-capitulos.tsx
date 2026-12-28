"use client";

/**
 * El televisor de los capítulos: el episodio elegido se reproduce dentro
 * de la TeleRetro (misma estética que /en-vivo, para ir familiarizando)
 * y debajo va el "control remoto": la lista de capítulos con miniatura.
 * El reproductor de YouTube se carga al tocar ▶ (antes solo hay una
 * miniatura): la página abre rápido y sin terceros. Con varias temporadas
 * aparece el selector.
 */
import { useState } from "react";
import { TeleRetro } from "@/components/en-vivo/tele-retro";
import { PlayIcon } from "@/components/icons";
import { track } from "@/lib/analytics/track";
import type { Capitulo } from "@/lib/sanity/capitulos";

function fmtFechaCR(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const s = new Intl.DateTimeFormat("es-CR", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "America/Costa_Rica",
  }).format(d);
  return s;
}

/** El título sin el prefijo del canal: el número ya se muestra aparte. */
function tituloLimpio(c: Capitulo): string {
  return c.titulo.replace(/^\s*sevive\.?la\s*\|\s*(?:episodio\s*\d+\s*:?\s*)?/i, "") || "Programa completo";
}

export function TeleCapitulos({ capitulos }: { capitulos: Capitulo[] }) {
  const [actual, setActual] = useState(capitulos[0]);
  // El iframe existe solo después de que la persona pide ver algo.
  const [reproduciendo, setReproduciendo] = useState(false);
  const temporadas = [...new Set(capitulos.map((c) => c.temporada))].sort((a, b) => b - a);
  const [temporada, setTemporada] = useState(temporadas[0]);
  const visibles = capitulos.filter((c) => c.temporada === temporada);

  if (!actual) return null;

  return (
    <div>
      <div className="mx-auto max-w-4xl">
        <TeleRetro>
          {reproduciendo ? (
            <iframe
              key={actual.youtubeId}
              src={`https://www.youtube-nocookie.com/embed/${actual.youtubeId}?playsinline=1&rel=0&autoplay=1`}
              title={actual.titulo}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 h-full w-full border-0"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setReproduciendo(true);
                track("capitulo_play", { capitulo: actual.titulo });
              }}
              aria-label={`Reproducir: ${tituloLimpio(actual)}`}
              className="group absolute inset-0 h-full w-full"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`https://i.ytimg.com/vi/${actual.youtubeId}/hqdefault.jpg`}
                alt=""
                fetchPriority="high"
                className="h-full w-full object-cover"
              />
              <span className="absolute inset-0 flex items-center justify-center">
                <span className="flex h-16 w-16 items-center justify-center rounded-full bg-white/90 text-ink transition-transform duration-200 group-hover:scale-105">
                  <PlayIcon width={28} height={28} className="ml-1" />
                </span>
              </span>
            </button>
          )}
        </TeleRetro>
      </div>
      <div className="mx-auto mt-4 max-w-4xl">
        <p className="text-lg font-bold leading-snug text-ink">
          {actual.numero ? `Capítulo ${actual.numero}: ` : ""}
          {tituloLimpio(actual)}
        </p>
        <p className="mt-1 text-sm text-muted">
          {fmtFechaCR(actual.fecha)}
          {actual.descripcion ? ` — ${actual.descripcion}` : ""}
        </p>
        {/* Salvavidas: si un reclamo de música bloquea el embed, el
            capítulo igual queda a un toque en YouTube. */}
        <a
          href={`https://www.youtube.com/watch?v=${actual.youtubeId}`}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track("capitulo_youtube", { capitulo: actual.titulo })}
          className="inline-flex min-h-11 items-center text-sm font-medium text-ink underline"
        >
          ¿No carga? Ver en YouTube ↗
        </a>
      </div>

      {capitulos.length > 1 ? (
        <section className="mt-12">
          <div className="flex items-baseline gap-3 border-b border-ink pb-2">
            <h2 className="label text-ink">
              {temporadas.length > 1 ? "Capítulos" : `Temporada ${temporada}`}
            </h2>
          </div>
          {temporadas.length > 1 ? (
            <div role="group" aria-label="Temporada" className="mt-4 flex flex-wrap gap-2">
              {temporadas.map((t) => (
                <button
                  key={t}
                  type="button"
                  aria-pressed={t === temporada}
                  onClick={() => setTemporada(t)}
                  className="pressable min-h-11 rounded-full border px-4 text-sm font-semibold"
                  style={
                    t === temporada
                      ? { background: "var(--color-ink)", borderColor: "var(--color-ink)", color: "var(--color-paper)" }
                      : { borderColor: "var(--color-rule)", color: "var(--color-ink)" }
                  }
                >
                  Temporada {t}
                </button>
              ))}
            </div>
          ) : null}
          <div className="mt-6 grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 md:grid-cols-4">
            {visibles.map((c) => {
              const activo = c.id === actual.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={activo}
                  onClick={() => {
                    setActual(c);
                    setReproduciendo(true);
                    track("capitulo_play", { capitulo: c.titulo });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="group text-left"
                >
                  <span
                    className={`imgzoom relative block overflow-hidden rounded-[var(--radius-md)] border-2 ${
                      activo ? "border-brand" : "border-transparent"
                    }`}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- Miniatura del CDN de YouTube: liviana y siempre al día. */}
                    <img
                      src={`https://i.ytimg.com/vi/${c.youtubeId}/hqdefault.jpg`}
                      alt=""
                      loading="lazy"
                      className="aspect-video w-full object-cover"
                    />
                    {activo ? (
                      <span className="label absolute bottom-2 left-2 rounded-full bg-brand px-2.5 py-1 text-[10px] text-brand-ink">
                        Viendo
                      </span>
                    ) : null}
                  </span>
                  <span className="mt-2 block text-sm font-bold leading-snug text-ink transition-colors group-hover:text-brand">
                    {c.numero ? `Cap. ${c.numero}: ` : ""}
                    {tituloLimpio(c)}
                  </span>
                  <span className="label mt-1 block text-faint">{fmtFechaCR(c.fecha)}</span>
                </button>
              );
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
