import type { Metadata } from "next";
import { FormEvento } from "@/components/publicar/form-evento";

export const metadata: Metadata = {
  title: "Publicá tu evento",
  description:
    "Publicá gratis tu evento en la agenda de SeViveLa: conciertos, ferias, teatro, talleres y planes en Costa Rica. Lo revisamos y te avisamos.",
  alternates: { canonical: "/publica-tu-evento" },
};

export default function PublicaTuEventoPage() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-10 md:py-14">
      <h1 className="text-[clamp(2.1rem,6vw,3.6rem)] leading-[1.02]">Publicá tu evento</h1>
      <p className="measure mt-3 leading-relaxed text-muted">
        Es gratis. La redacción revisa los datos antes de publicarlo y te escribe si
        falta algo.
      </p>
      <FormEvento />
    </section>
  );
}
