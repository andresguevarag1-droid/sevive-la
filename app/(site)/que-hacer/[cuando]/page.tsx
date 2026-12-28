import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getEventosProximos, type EventoAgenda } from "@/lib/sanity/listados";
import { enCurso, filtrarRango, type Rango } from "@/lib/agenda-fechas";
import { fmtEvento, fmtHasta } from "@/lib/sanity/queries";
import { WeekIndex } from "@/components/week-index";
import { BoletinAgenda } from "@/components/agenda/boletin-agenda";
import { TrackClicks } from "@/components/track-clicks";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/lib/site";

/**
 * /que-hacer/hoy · /que-hacer/este-fin-de-semana · /que-hacer/gratis
 * Páginas fijas para lo que la gente escribe en Google. Se llenan solas
 * desde la agenda. Con menos de 3 planes propios se completan con los
 * próximos y se marcan noindex: una página casi vacía no ayuda a nadie.
 */
const PAGINAS: Record<
  string,
  { rango: Rango; titulo: string; intro: string; descripcion: string; vacio: string }
> = {
  hoy: {
    rango: "hoy",
    titulo: "Qué hacer hoy en Costa Rica",
    intro: "Conciertos, ferias y planes que pasan hoy, con hora, lugar y precio.",
    descripcion:
      "Qué hacer hoy en Costa Rica: conciertos, ferias, teatro y planes de último minuto con hora, lugar y precio, verificados por SeViveLa.",
    vacio: "Hoy no tenemos planes confirmados. Esto es lo más próximo.",
  },
  "este-fin-de-semana": {
    rango: "finde",
    titulo: "Qué hacer este fin de semana en Costa Rica",
    intro: "Los planes del viernes al domingo, con hora, lugar y precio.",
    descripcion:
      "Qué hacer este fin de semana en Costa Rica: conciertos, ferias, festivales y planes en familia de viernes a domingo, verificados por SeViveLa.",
    vacio: "Este fin de semana todavía no tiene planes confirmados. Esto es lo más próximo.",
  },
  gratis: {
    rango: "gratis",
    titulo: "Planes gratis en Costa Rica",
    intro: "Conciertos, ferias y actividades con entrada gratuita.",
    descripcion:
      "Planes gratis en Costa Rica: conciertos, ferias, festivales y actividades culturales con entrada gratuita, con fecha y lugar verificados.",
    vacio: "Por ahora no hay planes gratuitos confirmados. Esto es lo más próximo.",
  },
};

const MINIMO = 3;

type Params = { cuando: string };

export const revalidate = 600;
export const dynamicParams = false;

export function generateStaticParams(): Params[] {
  return Object.keys(PAGINAS).map((cuando) => ({ cuando }));
}

async function cargar(rango: Rango) {
  const todos = (await getEventosProximos()).filter((e) => e.href && e.inicio);
  const propios = filtrarRango(todos, rango);
  const ids = new Set(propios.map((e) => e.id));
  const otros = propios.length < MINIMO ? todos.filter((e) => !ids.has(e.id)).slice(0, 6) : [];
  return { propios, otros };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { cuando } = await params;
  const p = PAGINAS[cuando];
  if (!p) return {};
  const { propios } = await cargar(p.rango);
  return {
    title: p.titulo,
    description: p.descripcion,
    alternates: { canonical: `/que-hacer/${cuando}` },
    ...(propios.length < MINIMO ? { robots: { index: false, follow: true } } : {}),
  };
}

const aFila = (e: EventoAgenda) => ({
  ...e,
  title: e.lugarNombre ? `${e.title}, ${e.lugarNombre}` : e.title,
  meta: enCurso(e) && e.fin ? fmtHasta(e.fin) : fmtEvento(e.inicio, Boolean(e.hora)),
});

export default async function QueHacerPage({ params }: { params: Promise<Params> }) {
  const { cuando } = await params;
  const p = PAGINAS[cuando];
  if (!p) notFound();
  const { propios, otros } = await cargar(p.rango);

  return (
    <section className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      {propios.length > 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: p.titulo,
            inLanguage: site.locale,
            itemListElement: propios.slice(0, 20).map((e, i) => ({
              "@type": "ListItem",
              position: i + 1,
              item: {
                "@type": "Event",
                name: e.title,
                startDate: e.inicio,
                ...(e.fin ? { endDate: e.fin } : {}),
                eventStatus: "https://schema.org/EventScheduled",
                location: {
                  "@type": "Place",
                  name: e.lugarNombre ?? "Costa Rica",
                  address: { "@type": "PostalAddress", addressCountry: e.pais ?? "CR" },
                },
                url: `${site.url}${e.href}`,
              },
            })),
          }}
        />
      ) : null}

      <header>
        <h1 className="text-[clamp(2.1rem,6vw,3.6rem)] leading-[1.02]">{p.titulo}</h1>
        <p className="measure mt-3 leading-relaxed text-muted">{p.intro}</p>
      </header>

      <nav aria-label="Otros días" className="mt-6 flex flex-wrap gap-2">
        {[
          { clave: "hoy", label: "Hoy" },
          { clave: "este-fin-de-semana", label: "Fin de semana" },
          { clave: "gratis", label: "Gratis" },
        ].map((o) => (
          <Link
            key={o.clave}
            href={`/que-hacer/${o.clave}`}
            aria-current={o.clave === cuando ? "page" : undefined}
            className="chip pressable border"
            style={
              o.clave === cuando
                ? { background: "var(--color-ink)", color: "var(--color-paper)", borderColor: "var(--color-ink)" }
                : { borderColor: "var(--color-rule)", color: "var(--color-muted)" }
            }
          >
            {o.label}
          </Link>
        ))}
        <Link href="/agenda" className="chip pressable border" style={{ borderColor: "var(--color-rule)", color: "var(--color-muted)" }}>
          Toda la agenda
        </Link>
      </nav>

      <TrackClicks module={`que_hacer_${p.rango}`}>
        {propios.length > 0 ? (
          <div className="mt-8">
            <WeekIndex items={propios.map(aFila)} />
          </div>
        ) : (
          <p className="mt-8 text-lg font-semibold leading-snug text-ink">{p.vacio}</p>
        )}
        {otros.length > 0 ? (
          <div className="mt-10">
            {propios.length > 0 ? <h2 className="label mb-2 text-ink">También se viene</h2> : null}
            <WeekIndex items={otros.map(aFila)} />
          </div>
        ) : null}
      </TrackClicks>

      <BoletinAgenda />
    </section>
  );
}
