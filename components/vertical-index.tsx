import Link from "next/link";
import type { SVGProps } from "react";
import { verticalsVisibles, type VerticalSlug } from "@/lib/site";
import { ArrowRightIcon } from "@/components/icons";

/**
 * Secciones como CARTEL DE FESTIVAL: bandas apiladas a lo ancho en la
 * paleta del flyer, nombre gigante en serif, ÍCONO TEMÁTICO fantasma de
 * fondo (sin números), verbo como pill y estrella al hover. Sólidos planos.
 * (En la banda amarilla el texto va morado profundo, como en el flyer.)
 */

type Paleta = {
  bg: string;
  text: string;
  sub: string;
  ghost: string;
  pill: string;
};

/** Orden visual de las bandas (igual que el menú; cada una con su color). */
const ORDEN_BANDAS: VerticalSlug[] = [
  "entretenimiento",
  "cultura",
  "experiencias",
  "ocio",
  "estilo-de-vida",
];

const FLYER_PALETTE: Record<VerticalSlug, Paleta> = {
  entretenimiento: {
    bg: "#2C1063",
    text: "#ffffff",
    sub: "rgba(255,255,255,0.85)",
    ghost: "rgba(255,255,255,0.22)",
    pill: "rgba(255,255,255,0.5)",
  },
  cultura: {
    bg: "#0F7480", // turquesa del flyer oscurecido: blanco encima da 5,5:1
    text: "#ffffff",
    sub: "rgba(255,255,255,0.9)",
    ghost: "rgba(255,255,255,0.28)",
    pill: "rgba(255,255,255,0.55)",
  },
  experiencias: {
    bg: "#DC138A",
    text: "#ffffff",
    sub: "#ffffff",
    ghost: "rgba(255,255,255,0.30)",
    pill: "rgba(255,255,255,0.55)",
  },
  ocio: {
    bg: "#FA872E",
    text: "#2C1063", // morado profundo: el blanco no llegaba a 4,5:1
    sub: "#2C1063",
    ghost: "rgba(44,16,99,0.20)",
    pill: "rgba(44,16,99,0.5)",
  },
  gastronomia: {
    bg: "#c22a20",
    text: "#ffffff",
    sub: "rgba(255,255,255,0.9)",
    ghost: "rgba(255,255,255,0.25)",
    pill: "rgba(255,255,255,0.5)",
  },
  turismo: {
    bg: "#a190d2",
    text: "#1a1526",
    sub: "#1a1526",
    ghost: "rgba(26,21,38,0.18)",
    pill: "rgba(26,21,38,0.5)",
  },
  "estilo-de-vida": {
    bg: "#F9ED48",
    text: "#2C1063", // morado profundo sobre amarillo, como el flyer
    sub: "#2C1063",
    ghost: "rgba(44,16,99,0.24)",
    pill: "rgba(44,16,99,0.5)",
  },
};

/* ── Pictogramas temáticos (geometría de señalética: trazo uniforme,
      terminales rectas, sin inclinación — serios, no cartoon) ── */
type IconProps = SVGProps<SVGSVGElement>;
const base = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.4,
  strokeLinecap: "square" as const,
  strokeLinejoin: "miter" as const,
  "aria-hidden": true,
};

/** Experiencias — brújula de instrumento: aro, marcas cardinales y aguja. */
function BrujulaIcon(p: IconProps) {
  return (
    <svg {...base} {...p}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v1.8M12 18.7v1.8M20.5 12h-1.8M5.3 12H3.5" />
      <path d="M12 6.6 13.9 12 12 17.4 10.1 12z" />
    </svg>
  );
}

/** Entretenimiento — boleto de entrada con perforación. */
function BoletoIcon(p: IconProps) {
  return (
    <svg {...base} {...p}>
      <rect x="3" y="7" width="18" height="10" rx="1.5" />
      <path d="M15.5 7v10" strokeDasharray="1.8 1.8" />
    </svg>
  );
}

/** Cultura — fachada clásica: frontón, columnata y basamento. */
function MuseoIcon(p: IconProps) {
  return (
    <svg {...base} {...p}>
      <path d="M3.5 9 12 4l8.5 5z" />
      <path d="M4.5 11.5h15" />
      <path d="M6 11.5v5.5M10 11.5v5.5M14 11.5v5.5M18 11.5v5.5" />
      <path d="M4.5 17h15M3.5 19.5h17" />
    </svg>
  );
}

/** Gastronomía — cubiertos verticales, paralelos. */
function CubiertosIcon(p: IconProps) {
  return (
    <svg {...base} {...p}>
      <path d="M6 3.5v4.5a2.2 2.2 0 0 0 2.2 2.2V20.5M10.4 3.5v4.5a2.2 2.2 0 0 1-2.2 2.2M8.2 3.5V8" />
      <path d="M16.6 20.5v-17c2.6 2.9 2.6 8.1 0 11" />
    </svg>
  );
}

/** Ocio — sombrilla: tiempo libre, sin agenda. */
function SombrillaIcon(p: IconProps) {
  return (
    <svg {...base} {...p}>
      <path d="M3.5 13a8.5 8.5 0 0 1 17 0z" />
      <path d="M7.75 13c0-4.7 1.9-8.5 4.25-8.5S16.25 8.3 16.25 13" />
      <path d="M12 13v7.5" />
    </svg>
  );
}

/** Turismo — volcán (cono con cráter), perfil del paisaje tico. */
function VolcanIcon(p: IconProps) {
  return (
    <svg {...base} {...p}>
      <path d="M9.2 6h5.6L20.5 19.5h-17z" />
      <path d="M9.9 12.5c1.4 1.2 2.8 1.2 4.2 0" />
    </svg>
  );
}

/** Estilo de vida — corazón simétrico, línea limpia. */
function CorazonIcon(p: IconProps) {
  return (
    <svg {...base} {...p}>
      <path d="M12 19.5C7.2 15.9 4.2 12.9 4.2 9.7 4.2 7.2 6.1 5.2 8.5 5.2c1.4 0 2.7.7 3.5 2 .8-1.3 2.1-2 3.5-2 2.4 0 4.3 2 4.3 4.5 0 3.2-3 6.2-7.8 9.8z" />
    </svg>
  );
}

const ICONO: Record<VerticalSlug, (p: IconProps) => React.JSX.Element> = {
  experiencias: BrujulaIcon,
  entretenimiento: BoletoIcon,
  cultura: MuseoIcon,
  ocio: SombrillaIcon,
  gastronomia: CubiertosIcon,
  turismo: VolcanIcon,
  "estilo-de-vida": CorazonIcon,
};

/** Estrella de cuatro puntas del flyer. */
function Estrella({ size, color, className }: { size: number; color: string; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill={color} aria-hidden className={className}>
      <path d="M12 0c1 6.5 4.5 10 12 12-7.5 2-11 5.5-12 12-1-6.5-4.5-10-12-12 7.5-2 11-5.5 12-12z" />
    </svg>
  );
}

export function VerticalIndex() {
  return (
    <div className="flex flex-col gap-2.5 md:gap-3">
      {ORDEN_BANDAS.map((slug) => verticalsVisibles.find((v) => v.slug === slug))
        .filter((v) => v !== undefined)
        .map((v) => {
        const p = FLYER_PALETTE[v.slug];
        const Icono = ICONO[v.slug];
        return (
          <Link
            key={v.slug}
            href={`/${v.slug}`}
            data-reveal="left"
            style={{ background: p.bg, color: p.text }}
            className="pressable group relative block overflow-hidden rounded-[var(--radius-lg)] shadow-[var(--shadow-card)] transition-[transform,box-shadow,filter] duration-300 ease-[var(--ease-out)] hover:shadow-[var(--shadow-card-hover)] md:hover:-translate-y-0.5 md:hover:brightness-105"
          >
            {/* pictograma fantasma: recto, centrado y con aire (sello, no sticker) */}
            <Icono
              className="pointer-events-none absolute right-12 top-1/2 h-16 w-16 -translate-y-1/2 md:right-24 md:h-20 md:w-20"
              style={{ color: p.ghost }}
            />

            {/* estrella que aparece al hover (solo puntero fino) */}
            <Estrella
              size={26}
              color={p.ghost}
              className="absolute left-[46%] top-3 hidden opacity-0 transition-opacity duration-300 group-hover:opacity-100 md:block"
            />

            <div className="relative flex items-center gap-4 px-5 py-5 md:gap-8 md:px-8 md:py-6">
              {/* verbo como pill */}
              <span
                className="label hidden shrink-0 rounded-full border px-3 py-1 md:inline-block"
                style={{ borderColor: p.pill, color: p.text }}
              >
                {v.verb}
              </span>

              <div className="min-w-0 flex-1">
                <span className="label mb-0.5 block md:hidden" style={{ color: p.sub }}>
                  {v.verb}
                </span>
                {/* voz de flyer: sans negra en mayúsculas, como el hero de campaña */}
                <span className="block font-sans text-[clamp(1.7rem,5vw,2.8rem)] font-black uppercase leading-[0.95] tracking-tight">
                  {v.name}
                </span>
                <span
                  className="clamp-2 mt-1 block max-w-xl text-[13px] leading-snug md:text-sm"
                  style={{ color: p.sub }}
                >
                  {v.blurb}
                </span>
              </div>

              <ArrowRightIcon
                width={26}
                height={26}
                className="shrink-0 transition-transform duration-300 group-hover:translate-x-1.5"
              />
            </div>
          </Link>
        );
      })}
    </div>
  );
}
