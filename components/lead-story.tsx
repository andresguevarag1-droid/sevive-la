import Link from "next/link";
import type { Story } from "@/lib/content";
import { verticalColor } from "@/lib/content";
import { EditorialImage } from "@/components/editorial-image";
import { CategoryLabel } from "@/components/kicker";
import { ArrowRightIcon } from "@/components/icons";

/**
 * Nota líder de portada — drama de revista: titular serif gigante,
 * la imagen manda, firma sobre regla de pelo y llamado a leer.
 */
export function LeadStory({
  story,
  as: Heading = "h1",
  prioridad = true,
}: {
  story: Story;
  /** "h2" cuando hay una campaña activa (el hero de campaña lleva el h1). */
  as?: "h1" | "h2";
  /** false en slides no visibles del carrusel (no compiten por el LCP). */
  prioridad?: boolean;
}) {
  const href = story.href ?? `/${story.vertical}`;
  const color = verticalColor(story.vertical);

  return (
    <article>
      {/* kicker de portada */}
      <div className="mb-5 flex items-baseline gap-3 border-b-2 border-ink pb-2">
        <span className="label text-brand">Portada</span>
        <span className="label tnum ml-auto text-faint">
          {new Intl.DateTimeFormat("es-CR", {
            weekday: "long",
            day: "numeric",
            month: "long",
            timeZone: "America/Costa_Rica",
          })
            .format(new Date())
            .replace(/^./, (c) => c.toUpperCase())}
        </span>
      </div>

      <div className="grid items-center gap-6 md:grid-cols-12 md:gap-12">
        <Link href={href} className="imgzoom relative block md:col-span-7">
          <EditorialImage
            src={story.img}
            alt=""
            ratio="3 / 2"
            priority={prioridad}
            vertical={story.vertical}
          />
          {/* barra de identidad de la vertical sobre la foto */}
          <span
            aria-hidden
            className="absolute bottom-0 left-0 h-1.5 w-24 md:w-32"
            style={{ background: color }}
          />
        </Link>

        <div className="md:col-span-5">
          <CategoryLabel vertical={story.vertical} type={story.type} />
          <Link href={href} className="mt-3 block">
            <Heading className="headline text-[clamp(1.9rem,6vw,4.1rem)] font-medium leading-[1.02] tracking-[-0.015em]">
              {story.title}
            </Heading>
          </Link>
          {story.dek ? (
            <p className="measure clamp-3 mt-4 text-base leading-relaxed text-muted md:mt-5 md:text-lg">
              {story.dek}
            </p>
          ) : null}
          <div className="mt-4 flex items-center justify-between gap-4 border-t border-rule pt-2 md:mt-6">
            <p className="label text-faint">
              {story.author ? `${story.author} — ` : ""}
              {story.meta}
            </p>
            <Link
              href={href}
              className="group flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-brand"
            >
              {story.href ? "Leer la nota" : "Ver sección"}
              <ArrowRightIcon
                width={16}
                height={16}
                className="transition-transform duration-300 group-hover:translate-x-1"
              />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
