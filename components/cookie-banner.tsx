"use client";

/**
 * Banner de consentimiento (D4, Ley 8968):
 * - Nada premarcado; aceptar y rechazar tienen el mismo peso visual.
 * - Dos permisos SEPARADOS: analítica (PostHog) y publicidad (píxel de Meta).
 * - "Elegir" abre las dos casillas, apagadas, para decidir una por una.
 * - Registra versión + fecha de la decisión; subir CONSENT_VERSION re-pregunta.
 */
import { useEffect, useState } from "react";
import Link from "next/link";
import { getConsentimiento, setConsentimiento, type Decision } from "@/lib/analytics/consent";

export function CookieBanner() {
  const [visible, setVisible] = useState(false);
  const [entrando, setEntrando] = useState(false);
  const [eligiendo, setEligiendo] = useState(false);
  const [analitica, setAnalitica] = useState(false);
  const [publicidad, setPublicidad] = useState(false);

  useEffect(() => {
    try {
      if (getConsentimiento()) return; // ya decidió (esta versión)
    } catch {
      return;
    }
    setVisible(true);
    // Un frame después para que la transición de entrada corra.
    requestAnimationFrame(() => requestAnimationFrame(() => setEntrando(true)));
  }, []);

  if (!visible) return null;

  function decidir(decision: Decision) {
    setConsentimiento(decision);
    setEntrando(false);
    setTimeout(() => setVisible(false), 240);
  }

  return (
    <div
      role="region"
      aria-label="Consentimiento de cookies"
      className="fixed inset-x-3 bottom-[calc(3.5rem+env(safe-area-inset-bottom)+0.75rem)] z-50 mx-auto max-w-md transition-[transform,opacity] duration-300 ease-[var(--ease-out)] md:inset-x-auto md:bottom-5 md:right-5"
      style={{
        transform: entrando ? "none" : "translateY(12px)",
        opacity: entrando ? 1 : 0,
      }}
    >
      <div
        className="rounded-[var(--radius-lg)] px-5 py-4 text-paper shadow-[0_18px_50px_-12px_rgba(26,21,38,0.55)]"
        style={{ background: "var(--color-ink)" }}
      >
        <p className="text-[13px] leading-relaxed text-paper/85">
          Además de lo esencial, con tu permiso medimos cómo se usa el sitio y
          compartimos tu visita con Meta para medir nuestros anuncios.{" "}
          <Link href="/legal/cookies" className="underline hover:text-paper">
            Política de cookies
          </Link>
        </p>

        {eligiendo ? (
          <fieldset className="mt-3 border-t border-paper/20 pt-1">
            <legend className="sr-only">Elegí qué permitís</legend>
            <label className="flex min-h-11 items-start gap-3 py-2 text-[13px] leading-snug text-paper/85">
              <input
                type="checkbox"
                checked={analitica}
                onChange={(e) => setAnalitica(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0"
              />
              <span>
                <strong className="text-paper">Analítica.</strong> Qué secciones se
                usan, para mejorar el sitio.
              </span>
            </label>
            <label className="flex min-h-11 items-start gap-3 py-2 text-[13px] leading-snug text-paper/85">
              <input
                type="checkbox"
                checked={publicidad}
                onChange={(e) => setPublicidad(e.target.checked)}
                className="mt-0.5 h-5 w-5 shrink-0"
              />
              <span>
                <strong className="text-paper">Publicidad.</strong> El píxel de Meta
                mide los anuncios de Facebook e Instagram.
              </span>
            </label>
            <button
              type="button"
              onClick={() => decidir({ analitica, publicidad })}
              className="pressable mt-2 min-h-11 w-full bg-brand px-4 py-2.5 text-sm font-bold uppercase tracking-wide text-brand-ink transition-colors hover:bg-brand-hover"
            >
              Guardar mi elección
            </button>
          </fieldset>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => decidir({ analitica: true, publicidad: true })}
                className="pressable min-h-11 border border-paper/40 px-3 py-2.5 text-sm font-bold text-paper transition-colors hover:border-paper"
              >
                Aceptar todo
              </button>
              <button
                type="button"
                onClick={() => decidir({ analitica: false, publicidad: false })}
                className="pressable min-h-11 border border-paper/40 px-3 py-2.5 text-sm font-bold text-paper transition-colors hover:border-paper"
              >
                Solo esenciales
              </button>
            </div>
            <button
              type="button"
              onClick={() => setEligiendo(true)}
              className="mt-1 min-h-11 w-full text-[13px] font-semibold text-paper/85 underline hover:text-paper"
            >
              Elegir qué permito
            </button>
          </>
        )}
      </div>
    </div>
  );
}
