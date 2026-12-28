"use client";

/**
 * Formulario "Publicá tu evento". Envía a /api/publicar-evento, que crea un
 * BORRADOR en el Studio. Los errores se muestran junto a cada campo y el
 * foco va al primero. Consentimiento nunca premarcado (Ley 8968).
 */
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { CONSENT_PUBLICAR_EVENTO } from "@/lib/consent";
import { isValidEmail, isValidPhone } from "@/lib/validation/client";
import { verticalsVisibles } from "@/lib/site";
import { TurnstileWidget } from "@/components/turnstile";
import { ConsentText } from "@/components/consent-text";
import { track } from "@/lib/analytics/track";
import { utmEnvio } from "@/lib/analytics/utm-client";

type Status = "idle" | "sending" | "ok" | "error";
type Errores = Record<string, string>;

const CAMPO =
  "mt-1.5 min-h-12 w-full rounded-[var(--radius-md)] border border-ink/35 bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-ink disabled:opacity-60";

function Campo({
  id,
  etiqueta,
  ayuda,
  error,
  children,
}: {
  id: string;
  etiqueta: string;
  ayuda?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">
        {etiqueta}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-sm font-medium text-error">
          {error}
        </p>
      ) : ayuda ? (
        <p id={`${id}-ayuda`} className="mt-1.5 text-[13px] text-muted">
          {ayuda}
        </p>
      ) : null}
    </div>
  );
}

export function FormEvento() {
  const [status, setStatus] = useState<Status>("idle");
  const [errores, setErrores] = useState<Errores>({});
  const [error, setError] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const empezado = useRef(false);
  const enviando = status === "sending";

  /** Atributos comunes: id, nombre y vínculo con su error o ayuda. */
  const props = (id: string, conAyuda = false) => ({
    id,
    name: id,
    disabled: enviando,
    className: CAMPO,
    "aria-invalid": errores[id] ? true : undefined,
    "aria-describedby": errores[id] ? `${id}-error` : conAyuda ? `${id}-ayuda` : undefined,
  });

  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (enviando) return;
    const form = e.currentTarget;
    const datos = new FormData(form);
    const v = (k: string) => ((datos.get(k) as string) ?? "").trim();

    const f: Errores = {};
    if (v("titulo").length < 4) f.titulo = "Contanos el nombre del evento.";
    if (!v("vertical")) f.vertical = "Elegí una categoría.";
    if (!v("fecha")) f.fecha = "Elegí la fecha del evento.";
    if (v("fechaFin") && v("fechaFin") < v("fecha"))
      f.fechaFin = "La fecha final no puede ser antes del inicio.";
    if (v("lugar").length < 3) f.lugar = "Contanos dónde es.";
    if (v("descripcion").length < 20)
      f.descripcion = "Contanos un poco más: qué es y para quién (mínimo 20 letras).";
    for (const k of ["enlace", "arte"])
      if (v(k) && !/^https?:\/\/[^\s.]+\.\S+$/i.test(v(k)))
        f[k] = "Pegá el enlace completo, con https://";
    if (v("organizador").length < 2) f.organizador = "¿Quién organiza?";
    if (v("contacto").length < 2) f.contacto = "Contanos tu nombre.";
    if (!isValidEmail(v("email"))) f.email = "Escribí un correo válido.";
    if (!isValidPhone(v("telefono"))) f.telefono = "Escribí un teléfono válido.";
    if (!datos.get("consent")) f.consent = "Necesitamos tu consentimiento para contactarte.";

    setErrores(f);
    setError("");
    const primero = Object.keys(f)[0];
    if (primero) {
      setStatus("error");
      form.querySelector<HTMLElement>(`#${primero}`)?.focus();
      return;
    }

    setStatus("sending");
    try {
      const res = await fetch("/api/publicar-evento", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          titulo: v("titulo"),
          vertical: v("vertical"),
          fecha: v("fecha"),
          hora: v("hora"),
          fechaFin: v("fechaFin"),
          lugar: v("lugar"),
          precio: v("precio"),
          descripcion: v("descripcion"),
          enlace: v("enlace"),
          arte: v("arte"),
          organizador: v("organizador"),
          contacto: v("contacto"),
          email: v("email").toLowerCase(),
          telefono: v("telefono"),
          consent: true,
          turnstileToken,
          website: v("website"),
          utm: utmEnvio(),
        }),
      });
      const data = (await res.json().catch(() => null)) as { ok: boolean; error?: string } | null;
      if (res.ok && data?.ok) {
        track("form_submit_success", { form: "publicar_evento" });
        setStatus("ok");
        window.scrollTo({ top: 0, behavior: "smooth" });
      } else {
        setStatus("error");
        setError(data?.error ?? "No pudimos recibir tu evento. Intentá de nuevo.");
      }
    } catch {
      setStatus("error");
      setError("Sin conexión. Revisá tu red e intentá de nuevo.");
    }
  }

  if (status === "ok") {
    return (
      <div role="status" className="card mt-8 px-5 py-6">
        <p className="text-lg font-bold text-ink">Recibimos tu evento.</p>
        <p className="mt-2 leading-relaxed text-muted">
          La redacción revisa los datos y te escribe al correo que dejaste cuando esté
          publicado o si falta algo.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      aria-busy={enviando}
      onFocus={() => {
        if (empezado.current) return;
        empezado.current = true;
        track("form_start", { form: "publicar_evento" });
      }}
      className="mt-8 space-y-5"
    >
      <Campo id="titulo" etiqueta="Nombre del evento" error={errores.titulo}>
        <input type="text" maxLength={140} required {...props("titulo")} />
      </Campo>
      <Campo id="vertical" etiqueta="Categoría" error={errores.vertical}>
        <select defaultValue="" required {...props("vertical")}>
          <option value="" disabled>
            Elegí una
          </option>
          {verticalsVisibles.map((x) => (
            <option key={x.slug} value={x.slug}>
              {x.name}
            </option>
          ))}
        </select>
      </Campo>
      <div className="grid gap-5 sm:grid-cols-3">
        <Campo id="fecha" etiqueta="Fecha" error={errores.fecha}>
          <input type="date" required {...props("fecha")} />
        </Campo>
        <Campo id="hora" etiqueta="Hora (opcional)">
          <input type="time" {...props("hora")} />
        </Campo>
        <Campo id="fechaFin" etiqueta="Último día (opcional)" error={errores.fechaFin}>
          <input type="date" {...props("fechaFin")} />
        </Campo>
      </div>
      <Campo id="lugar" etiqueta="Lugar" error={errores.lugar} ayuda="Nombre del sitio y cantón.">
        <input type="text" maxLength={140} required {...props("lugar", true)} />
      </Campo>
      <Campo
        id="precio"
        etiqueta="Precio (opcional)"
        ayuda="Ej. Desde ₡5.000, o Entrada gratuita."
      >
        <input type="text" maxLength={80} {...props("precio", true)} />
      </Campo>
      <Campo id="descripcion" etiqueta="De qué se trata" error={errores.descripcion}>
        <textarea rows={4} maxLength={800} required {...props("descripcion")} />
      </Campo>
      <Campo id="enlace" etiqueta="Enlace de entradas o información (opcional)" error={errores.enlace}>
        <input type="url" inputMode="url" placeholder="https://" {...props("enlace")} />
      </Campo>
      <Campo
        id="arte"
        etiqueta="Enlace al afiche (opcional)"
        error={errores.arte}
        ayuda="Una publicación de Instagram o un archivo en Drive."
      >
        <input type="url" inputMode="url" placeholder="https://" {...props("arte", true)} />
      </Campo>

      <fieldset className="space-y-5 border-t border-rule pt-6">
        <legend className="float-left w-full pb-4 text-lg font-bold text-ink">Quién lo organiza</legend>
        <div className="clear-both">
          <Campo id="organizador" etiqueta="Organización o marca" error={errores.organizador}>
            <input type="text" autoComplete="organization" maxLength={120} required {...props("organizador")} />
          </Campo>
        </div>
        <Campo id="contacto" etiqueta="Tu nombre" error={errores.contacto}>
          <input type="text" autoComplete="name" maxLength={80} required {...props("contacto")} />
        </Campo>
        <Campo id="email" etiqueta="Correo" error={errores.email} ayuda="No se publica.">
          <input type="email" autoComplete="email" required {...props("email", true)} />
        </Campo>
        <Campo id="telefono" etiqueta="Teléfono (opcional)" error={errores.telefono} ayuda="No se publica.">
          <input type="tel" autoComplete="tel" {...props("telefono", true)} />
        </Campo>
      </fieldset>

      {/* Honeypot anti-bot */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="absolute -left-[9999px] h-0 w-0 opacity-0"
      />

      <div>
        <label className="flex items-start gap-3 text-sm leading-relaxed text-muted">
          <input
            type="checkbox"
            id="consent"
            name="consent"
            required
            disabled={enviando}
            aria-describedby={errores.consent ? "consent-error" : undefined}
            className="mt-0.5 h-5 w-5 shrink-0"
          />
          <span>
            <ConsentText text={CONSENT_PUBLICAR_EVENTO.text} />
          </span>
        </label>
        {errores.consent ? (
          <p id="consent-error" className="mt-1.5 text-sm font-medium text-error">
            {errores.consent}
          </p>
        ) : null}
      </div>

      <TurnstileWidget onToken={setTurnstileToken} />

      {error ? (
        <p role="alert" className="text-sm font-medium text-error">
          {error}
        </p>
      ) : null}

      <button
        type="submit"
        disabled={enviando}
        className="pressable min-h-12 w-full bg-brand px-6 py-3 text-sm font-bold uppercase tracking-wide text-brand-ink transition-colors hover:bg-brand-hover disabled:cursor-wait disabled:opacity-70 sm:w-auto"
      >
        {enviando ? "Enviando…" : "Enviar evento"}
      </button>
    </form>
  );
}
