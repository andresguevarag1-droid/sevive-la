"use client";

/**
 * Enlace de una tarjeta de reel: dentro de un <VisorVideos> abre el video en
 * el propio sitio. Sin visor (o sin embed posible) va a la plataforma en
 * pestaña nueva; sin `videoUrl`, a la videoteca.
 * Cada toque queda medido (recirc_click · module videoteca).
 */
import Link from "next/link";
import type { CSSProperties, MouseEvent, ReactNode } from "react";
import { track } from "@/lib/analytics/track";
import { useVisor } from "@/components/videos/visor";

export function ReelCardLink({
  href,
  className,
  style,
  children,
}: {
  /** URL del video real; si falta, la tarjeta lleva a /videos. */
  href?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const destino = href || "/videos";
  const externo = /^https?:\/\//i.test(destino);
  const abrirEnVisor = useVisor();
  const alClic = (e: MouseEvent<HTMLAnchorElement>) => {
    track("recirc_click", { module: "videoteca", href: destino });
    // Clic con modificador o botón central: la persona quiere otra pestaña.
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    if (externo && abrirEnVisor?.(destino)) e.preventDefault();
  };

  return externo ? (
    <a
      href={destino}
      target="_blank"
      rel="noopener noreferrer"
      onClick={alClic}
      className={className}
      style={style}
    >
      {children}
    </a>
  ) : (
    <Link href={destino} onClick={alClic} className={className} style={style}>
      {children}
    </Link>
  );
}
