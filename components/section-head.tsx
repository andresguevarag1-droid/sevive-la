import { RecircLink } from "@/components/recirc-link";

/**
 * Divisor de sección estilo revista: número + etiqueta sobre regla gruesa.
 * `tone="dark"` para usarlo sobre bandas de tinta (texto papel).
 */
export function SectionHead({
  index,
  label,
  href,
  action = "Ver todo",
  tone = "light",
}: {
  index: string;
  label: string;
  href?: string;
  action?: string;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div
      data-reveal
      className={`mb-6 flex min-h-11 items-center gap-3 border-b ${
        dark ? "border-paper/40" : "border-ink"
      }`}
    >
      {index ? <span className="label tnum text-brand">{index}</span> : null}
      <h2 className={`label ${dark ? "text-paper" : "text-ink"}`}>{label}</h2>
      {href ? (
        <RecircLink
          href={href}
          module={`section_${label.toLowerCase().replace(/\s+/g, "_")}`}
          className={`ml-auto inline-flex min-h-11 items-center text-[13px] font-medium underline-offset-4 hover:underline ${
            dark ? "text-paper/70 hover:text-paper" : "text-muted"
          }`}
        >
          {action}
        </RecircLink>
      ) : null}
    </div>
  );
}
