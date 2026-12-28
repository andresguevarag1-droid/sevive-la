import type { Metadata } from "next";
import Link from "next/link";
import { getHomeContent } from "@/lib/sanity/queries";
import { getCampanasActivas } from "@/lib/sanity/campana";
import { getAvisoActivo } from "@/lib/sanity/aviso";
import { getEstadoEnVivo } from "@/lib/sanity/transmision";
import { HeroCampanaCarrusel } from "@/components/campana/hero-campana-carrusel";
import { HeroAviso } from "@/components/aviso/hero-aviso";
import { BandaEnVivo } from "@/components/en-vivo/banda-en-vivo";
import { PortadaCarrusel } from "@/components/portada-carrusel";
import { SectionHead } from "@/components/section-head";
import { WeekIndex } from "@/components/week-index";
import { QueHacemosHoy } from "@/components/home/que-hacemos-hoy";
import { getEventosProximos } from "@/lib/sanity/listados";
import { gruposDePlanes } from "@/lib/planes-home";
import { VerticalIndex } from "@/components/vertical-index";
import { StoryCard } from "@/components/story-card";
import { VideoRow } from "@/components/video-row";
import { Beneficios } from "@/components/beneficios";
import { SubscribeEditorial } from "@/components/subscribe-editorial";
import { SearchIcon } from "@/components/icons";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const quickFilters = [
  { label: "Hoy", href: "/agenda?f=hoy" },
  { label: "Este fin de semana", href: "/agenda?f=finde" },
  { label: "Agenda completa", href: "/agenda" },
];

/**
 * Bloque "¿Qué hacemos?" arriba de la portada. Oculto por decisión editorial
 * (28 dic 2026): con `true` vuelve, y la lista "Próximos días" se retira sola.
 */
const MOSTRAR_QUE_HACEMOS: boolean = false;

export default async function HomePage() {
  // Contenido desde Sanity (con fallback a mock por sección) + campañas activas.
  const [{ portadas: todasPortadas, week, features: todasDestacadas, videos, beneficios }, eventos, campanas, aviso, enVivo] =
    await Promise.all([
      getHomeContent(),
      MOSTRAR_QUE_HACEMOS ? getEventosProximos() : [],
      getCampanasActivas(),
      getAvisoActivo(),
      getEstadoEnVivo(),
    ]);
  // Las campañas/sorteos rotan en el carrusel del hero; si además hay un
  // aviso activo (ej. cobertura especial), entra como primera slide. Sin
  // campañas, el aviso va solo.
  const heroActivo = campanas.length > 0 ? "campana" : aviso ? "aviso" : null;

  // "¿Qué hacemos?" va arriba de todo, salvo que haya un sorteo corriendo:
  // ahí manda la campaña (es la conversión) y el bloque queda justo debajo.
  const grupos = gruposDePlanes(eventos);
  const planesArriba = grupos.length > 0 && campanas.length === 0;
  const bloquePlanes =
    grupos.length > 0 ? <QueHacemosHoy grupos={grupos} as={planesArriba ? "h1" : "h2"} /> : null;

  // Si el aviso del hero ya lleva a una nota de portada, no se repite abajo.
  const portadas = aviso
    ? todasPortadas.filter((p) => p.href !== aviso.ctaHref)
    : todasPortadas;
  // "Destacado" no repite lo que ya está arriba.
  const yaVisibles = new Set([aviso?.ctaHref, ...portadas.map((p) => p.href)]);
  const features = todasDestacadas.filter((f) => !yaVisibles.has(f.href));
  const quickFiltersVisibles =
    campanas.length > 0
      ? [...quickFilters, { label: "Dinámicas", href: "/dinamicas" }]
      : quickFilters;

  // Eventos reales del índice → datos estructurados de la portada (SEO/GEO).
  const eventosLd = week.filter((s) => s.fechaIso && s.href);

  // Numeración editorial continua: las secciones vacías se ocultan y las
  // visibles se numeran en orden (01, 02…), sin huecos.
  let contadorSeccion = 0;
  const num = () => String(++contadorSeccion).padStart(2, "0");

  return (
    <>
      {eventosLd.length > 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Próximos días en Costa Rica",
            inLanguage: site.locale,
            itemListElement: eventosLd.map((s, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Event",
                name: s.title,
                startDate: s.fechaIso,
                eventStatus: "https://schema.org/EventScheduled",
                location: {
                  "@type": "Place",
                  name: "Costa Rica",
                  address: { "@type": "PostalAddress", addressCountry: "CR" },
                },
                url: `${site.url}${s.href}`,
              },
            })),
          }}
        />
      ) : null}

      {/* ── Banda EN VIVO (solo mientras hay transmisión encendida) ── */}
      {enVivo.activa ? <BandaEnVivo transmision={enVivo.activa} /> : null}

      {planesArriba ? bloquePlanes : null}

      {/* ── HERO de campaña (una o varias en carrusel automático; solo si el equipo las activó en el Studio) ── */}
      {campanas.length > 0 ? (
        <HeroCampanaCarrusel campanas={campanas} aviso={aviso} />
      ) : aviso ? (
        <HeroAviso aviso={aviso} as={planesArriba ? "h2" : "h1"} />
      ) : null}

      {!planesArriba ? bloquePlanes : null}

      {/* ── Barra de servicio: búsqueda + filtros rápidos ── */}
      <div className="border-b border-rule">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2.5">
          <form action="/buscar" className="flex max-w-md flex-1 items-center gap-2">
            <SearchIcon width={18} height={18} className="shrink-0 text-faint" />
            <input
              name="q"
              type="search"
              placeholder="Buscar qué hacer, dónde comer, a dónde ir…"
              aria-label="Buscar"
              className="w-full bg-transparent text-base text-ink outline-none placeholder:text-faint"
            />
          </form>
          <nav aria-label="Accesos rápidos" className="hidden shrink-0 items-center gap-3 text-[13px] text-muted md:flex">
            {quickFiltersVisibles.map((f, i) => (
              <span key={f.href} className="flex items-center gap-3">
                <Link href={f.href} className="ulink hover:text-ink">
                  {f.label}
                </Link>
                {i < quickFiltersVisibles.length - 1 ? (
                  <span className="text-rule">·</span>
                ) : null}
              </span>
            ))}
          </nav>
        </div>
      </div>

      {/* ── Portada(s): con varias notas marcadas, carrusel que rota solo ── */}
      {portadas.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 pt-6 pb-10 md:pt-12 md:pb-16">
          <PortadaCarrusel stories={portadas} as={heroActivo || planesArriba ? "h2" : "h1"} />
        </section>
      ) : null}

      {/* ── Próximos días (la agenda en portada cuando el bloque está oculto) ── */}
      {!MOSTRAR_QUE_HACEMOS && week.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 py-10 md:py-14">
          <SectionHead index={num()} label="Próximos días" href="/agenda" action="Agenda completa" />
          <WeekIndex items={week} />
        </section>
      ) : null}

      {/* ── Secciones (banda lila de marca) ── */}
      <section style={{ background: "var(--color-paper-2)" }}>
        <div className="mx-auto max-w-6xl px-4 py-12 md:py-14">
          <SectionHead index={num()} label="Secciones" />
          <VerticalIndex />
        </div>
      </section>

      {/* ── Destacado ── */}
      {features.length > 0 ? (
        <section className="mx-auto max-w-6xl px-4 py-12 md:py-14">
          <SectionHead index={num()} label="Destacado" href={`/${features[0]?.vertical ?? "cultura"}`} action="Más notas" />
          <div className="grid grid-cols-1 gap-x-8 gap-y-8 sm:grid-cols-2 md:grid-cols-3">
            {features.map((s) => (
              <div key={s.id} data-reveal>
                <StoryCard story={s} />
              </div>
            ))}
          </div>
        </section>
      ) : null}

      {/* ── En video (banda de tinta: las miniaturas mandan) ── */}
      {videos.length > 0 ? (
        <section style={{ background: "var(--color-ink)" }}>
          <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
            <SectionHead index={num()} label="En video" href="/videos" action="Videoteca" tone="dark" />
            <VideoRow items={videos} />
          </div>
        </section>
      ) : null}

      {/* ── Cuponera: banda lila de marca, cupones-sticker recortables ── */}
      {beneficios.length > 0 ? (
        <section style={{ background: "var(--color-lilac)" }}>
          <div className="mx-auto max-w-6xl px-4 py-12 md:py-16">
            <SectionHead index={num()} label="Cuponera" href="/promociones" action="Todos los cupones" />
            <Beneficios items={beneficios} conVendedora sobreLila />
          </div>
        </section>
      ) : null}

      {/* ── Boletín ── */}
      <SubscribeEditorial index={num()} />
    </>
  );
}
