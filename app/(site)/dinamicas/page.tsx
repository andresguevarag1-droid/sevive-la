import type { Metadata } from "next";
import Link from "next/link";
import { getDinamicasAbiertas } from "@/lib/sanity/dinamica";
import { getCampanasActivas } from "@/lib/sanity/campana";
import { SubscribeEditorial } from "@/components/subscribe-editorial";
import { EditorialImage } from "@/components/editorial-image";
import { CategoryLabel } from "@/components/kicker";
import { JsonLd } from "@/components/json-ld";
import { site } from "@/lib/site";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Dinámicas",
  description:
    "Participá gratis en las dinámicas de SeViveLa y ganate experiencias, entradas y planes en Costa Rica. Sin costo: llenás el formulario y ya quedás participando.",
  alternates: { canonical: "/dinamicas" },
};

export default async function DinamicasPage() {
  // Los sorteos grandes son "campaña" y los pequeños "dinámica": para la
  // persona son lo mismo, así que aquí se listan juntos.
  const [campanas, abiertas] = await Promise.all([
    getCampanasActivas(),
    getDinamicasAbiertas(),
  ]);
  const dinamicas = [
    ...campanas.map((c) => ({
      id: c.id,
      slug: c.slug,
      title: c.titulo,
      vertical: c.vertical,
      premio: c.premio,
      imagen: c.imagenHero,
      imagenAlt: c.imagenHeroAlt,
      inicio: c.inicia,
      cierre: c.termina,
      marca: c.patrocinador,
      patrocinado: c.patrocinado,
    })),
    ...abiertas,
  ];

  return (
    <>
    <section className="mx-auto max-w-6xl px-4 py-10 md:py-14">
      <header>
        <p className="label text-brand">Participá gratis</p>
        <h1 className="mt-2 text-[clamp(2.4rem,7vw,4.5rem)]">Dinámicas</h1>
        <p className="measure mt-3 leading-relaxed text-muted">
          Premios reales de marcas aliadas: experiencias, cenas y escapadas.
          Participar nunca cuesta nada.
        </p>
      </header>

      {dinamicas.length > 0 ? (
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "ItemList",
            name: "Dinámicas abiertas de SeViveLa",
            itemListElement: dinamicas.slice(0, 20).map((d, i) => ({
              "@type": "Event",
              position: i + 1,
              name: d.title,
              startDate: d.inicio,
              endDate: d.cierre,
              eventAttendanceMode: "https://schema.org/OnlineEventAttendanceMode",
              image: d.imagen,
              url: `${site.url}/dinamicas/${d.slug}`,
              offers: { "@type": "Offer", price: "0", priceCurrency: "CRC" },
            })),
          }}
        />
      ) : null}

      {dinamicas.length === 0 ? (
        /* ── Estado vacío ── */
        <div className="mt-8 border-t border-rule pt-6">
          <h2 className="max-w-lg text-2xl">No hay dinámicas abiertas en este momento.</h2>
          <p className="mt-3 max-w-md leading-relaxed text-muted">
            Dejá tu correo aquí abajo y te avisamos apenas abra la próxima. Mientras
            tanto,{" "}
            <Link href="/agenda" className="font-semibold text-brand underline">
              mirá los planes que vienen
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 md:grid-cols-3">
          {dinamicas.map((d) => (
            <article key={d.id}>
              <Link href={`/dinamicas/${d.slug}`} className="imgzoom block">
                <EditorialImage src={d.imagen} alt={d.imagenAlt ?? d.title} ratio="3 / 2" />
              </Link>
              <div className="pt-3.5">
                <CategoryLabel vertical={d.vertical} />
                <Link href={`/dinamicas/${d.slug}`} className="mt-2 block">
                  <h2 className="text-xl font-bold tracking-tight leading-snug text-ink transition-colors hover:text-brand">
                    {d.title}
                  </h2>
                </Link>
                <p className="clamp-2 mt-1.5 text-sm leading-relaxed text-muted">
                  {d.premio}
                </p>
                {d.patrocinado && d.marca ? (
                  <p className="label mt-2.5 text-faint">
                    Patrocinado · {d.marca}
                  </p>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
    {dinamicas.length === 0 ? <SubscribeEditorial /> : null}
    </>
  );
}
