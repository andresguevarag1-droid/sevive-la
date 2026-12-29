/**
 * "Publicá tu evento": honeypot → Zod → rate-limit → anti-bots → borrador
 * en Sanity + contacto en Supabase + aviso a redacción.
 * - NUNCA publica: nace como borrador y lo aprueba una persona en el Studio.
 * - El contacto (dato personal) va a brand_leads, jamás a Sanity: el dataset
 *   es público y separar contenido de personas es regla dura del proyecto.
 */
import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { publicarEventoSchema } from "@/lib/validation/publicar-evento";
import { CONSENT_PUBLICAR_EVENTO } from "@/lib/consent";
import { getServiceClient } from "@/lib/supabase/server";
import { getClientIp, getUserAgent } from "@/lib/server/request-meta";
import { checkRateLimit } from "@/lib/server/rate-limit";
import { verificarHumano } from "@/lib/server/humano";
import { emailEnabled, enviarCorreo } from "@/lib/server/email";
import { getWriteClient } from "@/lib/server/sanity-escritura";
import { diaCR } from "@/lib/agenda-fechas";
import { site } from "@/lib/site";

export const runtime = "nodejs";

/** Tope diario de borradores: freno anti-spam aunque Upstash no esté. */
const MAX_POR_DIA = 40;

const slugDe = (t: string) =>
  t
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const fallo = (error: string, status: number) =>
  NextResponse.json({ ok: false, error }, { status });

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return fallo("Cuerpo inválido.", 400);
  }
  // Honeypot: si un bot llenó el campo oculto, fingir éxito y no guardar nada.
  if (typeof body === "object" && body !== null && (body as { website?: unknown }).website) {
    return NextResponse.json({ ok: true });
  }

  const parsed = publicarEventoSchema.safeParse(body);
  if (!parsed.success) {
    return fallo(parsed.error.issues[0]?.message ?? "Datos inválidos.", 400);
  }
  const d = parsed.data;
  if ((d.fechaFin || d.fecha) < diaCR(new Date())) {
    return fallo("Esa fecha ya pasó. Revisala e intentá de nuevo.", 400);
  }

  const ip = getClientIp(req);
  const { allowed } = await checkRateLimit("publicar-evento", ip);
  if (!allowed) return fallo("Demasiados intentos. Probá de nuevo en unos minutos.", 429);
  if (!(await verificarHumano("publicar-evento", d.turnstileToken, ip))) {
    return fallo("No pudimos verificar que sos una persona. Recargá e intentá de nuevo.", 403);
  }

  const sanity = getWriteClient();
  const db = getServiceClient();
  if (!sanity || !db) {
    return fallo(`Estamos en configuración. Escribinos a hola@${site.domain}`, 503);
  }

  try {
    const hoy = await sanity.fetch<number>(
      /* groq */ `count(*[_type == "evento" && _id in path("drafts.evento-enviado-*") && dateTime(_createdAt) > dateTime(now()) - 86400])`
    );
    if (hoy >= MAX_POR_DIA) {
      return fallo(`Hoy recibimos muchos eventos. Escribinos a hola@${site.domain}`, 429);
    }

    // Primero el contacto: sin él, el borrador no se puede coordinar.
    const { error } = await db.from("brand_leads").insert({
      brand_name: d.organizador,
      contact_name: d.contacto,
      email: d.email,
      phone: d.telefono || null,
      interest: "otro",
      message: `Evento enviado: ${d.titulo} (${d.fecha}). Lugar: ${d.lugar}.`,
      utm: d.utm && Object.keys(d.utm).length > 0 ? d.utm : null,
      consent_text: CONSENT_PUBLICAR_EVENTO.text,
      consent_version: CONSENT_PUBLICAR_EVENTO.version,
      ip,
      user_agent: getUserAgent(req),
    });
    if (error) throw error;

    await sanity.create({
      _id: `drafts.evento-enviado-${randomUUID()}`,
      _type: "evento",
      title: d.titulo,
      slug: { _type: "slug", current: `${slugDe(d.titulo)}-${d.fecha.slice(0, 4)}` },
      vertical: d.vertical,
      inicio: `${d.fecha}T${d.hora || "12:00"}:00-06:00`,
      horaPorConfirmar: !d.hora,
      ...(d.fechaFin && d.fechaFin > d.fecha ? { fin: `${d.fechaFin}T23:59:00-06:00` } : {}),
      lugar: d.lugar,
      descripcion: d.descripcion,
      organizador: d.organizador,
      ...(d.precio ? { precioDesde: d.precio } : {}),
      ...(d.enlace ? { enlace: d.enlace } : {}),
    });
  } catch (err) {
    console.error("[publicar-evento] no se pudo guardar:", err);
    return fallo("No pudimos recibir tu evento. Intentá de nuevo.", 500);
  }

  if (emailEnabled) {
    try {
      await enviarCorreo(`hola@${site.domain}`, {
        subject: `Evento nuevo por revisar: ${d.titulo}`,
        html: `<p><strong>${esc(d.titulo)}</strong><br>${esc(d.fecha)}${d.hora ? `, ${esc(d.hora)}` : ""} · ${esc(d.lugar)}</p>
<p>${esc(d.descripcion)}</p>
<p>Organiza: ${esc(d.organizador)}<br>Contacto: ${esc(d.contacto)} (${esc(d.email)}${d.telefono ? `, ${esc(d.telefono)}` : ""})${d.arte ? `<br>Afiche: ${esc(d.arte)}` : ""}</p>
<p>Está en borrador. Revisalo en el Studio, en Agenda, bandeja «Enviados por organizadores»: ${site.url}/studio</p>`,
      });
    } catch (err) {
      console.error("[publicar-evento] aviso interno falló (no fatal):", err);
    }
  }

  return NextResponse.json({ ok: true });
}
