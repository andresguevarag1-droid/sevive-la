"use client";

/**
 * Visor de videos dentro del sitio: tocar una tarjeta abre el reel a pantalla
 * completa y de ahí se pasa al siguiente, sin salir a Instagram.
 * - El embed de Instagram se carga SOLO al abrir (nada de terceros antes).
 * - Se navega con botones, flechas del teclado o deslizando sobre la barra.
 * - Un enlace sin embed conocido se abre como siempre, en su plataforma.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { track } from "@/lib/analytics/track";

export type VideoVisor = { id: string; titulo: string; href?: string };

/** URL del embed, o null si el enlace no se puede incrustar. */
export function urlEmbed(href?: string): string | null {
  if (!href) return null;
  const ig = href.match(/instagram\.com\/(?:[^/]+\/)?(?:reel|reels|p)\/([\w-]+)/i);
  if (ig) return `https://www.instagram.com/reel/${ig[1]}/embed/`;
  const yt = href.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|shorts\/|live\/|embed\/))([\w-]{11})/i);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt[1]}?playsinline=1&rel=0&autoplay=1`;
  return null;
}

const VisorContexto = createContext<((href: string) => boolean) | null>(null);

/** Devuelve abrir(href): true si el visor lo tomó, false si hay que navegar. */
export const useVisor = () => useContext(VisorContexto);

export function VisorVideos({ items, children }: { items: VideoVisor[]; children: ReactNode }) {
  const lista = useMemo(() => items.filter((v) => urlEmbed(v.href)), [items]);
  const [indice, setIndice] = useState<number | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const toqueY = useRef<number | null>(null);
  const abierto = indice !== null;
  const actual = indice !== null ? lista[indice] : null;

  const abrir = useCallback(
    (href: string) => {
      const i = lista.findIndex((v) => v.href === href);
      if (i < 0) return false;
      setIndice(i);
      track("video_open", { titulo: lista[i].titulo });
      return true;
    },
    [lista]
  );

  const mover = useCallback(
    (paso: 1 | -1) => {
      setIndice((i) => {
        if (i === null) return i;
        const destino = i + paso;
        if (destino < 0 || destino >= lista.length) return i;
        track("video_next", { direccion: paso === 1 ? "siguiente" : "anterior" });
        return destino;
      });
    },
    [lista.length]
  );

  // <dialog> nativo: atrapa el foco, cierra con Escape y devuelve el foco solo.
  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = "hidden";
    }
    if (!abierto && d.open) d.close();
    return () => {
      document.documentElement.style.overflow = "";
    };
  }, [abierto]);

  return (
    <VisorContexto.Provider value={abrir}>
      {children}
      <dialog
        ref={dialogo}
        aria-label="Videos de SeViveLa"
        onClose={() => setIndice(null)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown" || e.key === "ArrowRight") mover(1);
          if (e.key === "ArrowUp" || e.key === "ArrowLeft") mover(-1);
        }}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-ink p-0 text-paper backdrop:bg-ink"
      >
        {actual ? (
          <div className="mx-auto flex h-full max-w-lg flex-col pt-safe">
            <div className="flex items-center justify-between gap-3 px-4">
              <p className="tnum text-[13px] text-paper/75" aria-live="polite">
                {indice! + 1} de {lista.length}
              </p>
              <button
                type="button"
                onClick={() => setIndice(null)}
                className="min-h-11 px-2 text-sm font-semibold text-paper"
              >
                Cerrar
              </button>
            </div>

            <div className="relative min-h-0 flex-1 bg-black">
              <p className="absolute inset-0 flex items-center justify-center text-sm text-paper/60">
                Cargando el video…
              </p>
              <iframe
                key={actual.id}
                src={urlEmbed(actual.href) ?? undefined}
                title={actual.titulo}
                allow="autoplay; encrypted-media; fullscreen; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 h-full w-full border-0"
              />
            </div>

            {/* Barra inferior: aquí también se puede deslizar para cambiar. */}
            <div
              className="px-4 pt-3"
              style={{ paddingBottom: "calc(1rem + env(safe-area-inset-bottom))" }}
              onTouchStart={(e) => {
                toqueY.current = e.touches[0]?.clientY ?? null;
              }}
              onTouchEnd={(e) => {
                const desde = toqueY.current;
                toqueY.current = null;
                if (desde === null) return;
                const delta = (e.changedTouches[0]?.clientY ?? desde) - desde;
                if (Math.abs(delta) > 40) mover(delta < 0 ? 1 : -1);
              }}
            >
              <h2 className="clamp-2 font-sans text-base font-bold leading-snug text-paper">
                {actual.titulo}
              </h2>
              <a
                href={actual.href}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => track("video_exit_instagram", { titulo: actual.titulo })}
                className="inline-flex min-h-11 items-center text-[13px] text-paper/80 underline"
              >
                {/instagram/i.test(actual.href ?? "") ? "Ver en Instagram" : "Ver en YouTube"}
              </a>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => mover(-1)}
                  disabled={indice === 0}
                  className="pressable min-h-11 border border-paper/40 text-sm font-semibold text-paper disabled:opacity-40"
                >
                  Anterior
                </button>
                <button
                  type="button"
                  onClick={() => mover(1)}
                  disabled={indice === lista.length - 1}
                  className="pressable min-h-11 bg-paper text-sm font-semibold text-ink disabled:opacity-40"
                >
                  Siguiente
                </button>
              </div>
            </div>
          </div>
        ) : null}
      </dialog>
    </VisorContexto.Provider>
  );
}
