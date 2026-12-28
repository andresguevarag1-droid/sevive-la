/**
 * Cron diario (7:30 CR): alerta de contenido. En setiembre de 2026 la agenda
 * dejó de cargarse y nadie se enteró hasta diciembre; esto avisa a tiempo.
 * Correo a redacción cuando: quedan pocos planes por venir, las guías
 * semanales dejaron de salir o los robots de Instagram están sin token.
 * Máximo un correo por semana mientras el problema siga igual.
 */
import { NextResponse } from "next/server";
import { cronAutorizado } from "@/lib/server/cron-auth";
import { emailEnabled, enviarCorreo } from "@/lib/server/email";
import { leerConfig, guardarConfig } from "@/lib/server/config-app";
import { client } from "@/sanity/lib/client";
import { site } from "@/lib/site";

export const runtime = "nodejs";
export const maxDuration = 60;

const MIN_EVENTOS = 10;
const DIAS_SIN_GUIA = 8;
const CLAVE = "salud_contenido_ultimo_aviso";
const DIA_MS = 86400000;

export async function GET(req: Request) {
  if (!cronAutorizado(req)) {
    return NextResponse.json({ ok: false, error: "No autorizado." }, { status: 401 });
  }

  const [datos, tokenGuardado, avisoPrevio] = await Promise.all([
    client.fetch<{ proximos: number; mes: number; ultimaGuia: string | null }>(
      /* groq */ `{
        "proximos": count(*[_type == "evento" && (inicio >= now() || fin >= now())]),
        "mes": count(*[_type == "evento" && inicio >= now() && inicio <= $en30]),
        "ultimaGuia": *[_type == "cronica" && _id match "cronica-finde-*" && fecha <= now()] | order(fecha desc)[0].fecha
      }`,
      { en30: new Date(Date.now() + 30 * DIA_MS).toISOString() },
      { cache: "no-store" }
    ),
    leerConfig("instagram_access_token"),
    leerConfig(CLAVE),
  ]);

  const problemas: { clave: string; texto: string }[] = [];
  if (datos.proximos < MIN_EVENTOS) {
    problemas.push({
      clave: "agenda",
      texto: `La agenda tiene ${datos.proximos} ${datos.proximos === 1 ? "plan" : "planes"} por venir. Lo mínimo sano es ${MIN_EVENTOS}.`,
    });
  } else if (datos.mes === 0) {
    problemas.push({ clave: "mes", texto: "No hay ningún evento cargado para los próximos 30 días." });
  }
  const diasGuia = datos.ultimaGuia
    ? Math.floor((Date.now() - new Date(datos.ultimaGuia).getTime()) / DIA_MS)
    : null;
  if (diasGuia === null || diasGuia > DIAS_SIN_GUIA) {
    problemas.push({
      clave: "guias",
      texto:
        diasGuia === null
          ? "Nunca se ha publicado la guía «Los planes del finde»."
          : `La guía «Los planes del finde» no sale hace ${diasGuia} días.`,
    });
  }
  if (!tokenGuardado && !process.env.IG_ACCESS_TOKEN && !process.env.INSTAGRAM_ACCESS_TOKEN) {
    problemas.push({
      clave: "instagram",
      texto:
        "Los robots de Instagram están dormidos: falta IG_ACCESS_TOKEN en Vercel. Sin él no entran reels ni eventos solos.",
    });
  }

  if (problemas.length === 0) return NextResponse.json({ ok: true, problemas: [] });

  const huella = problemas.map((p) => p.clave).join(",");
  const previo = avisoPrevio ? (JSON.parse(avisoPrevio) as { huella: string; fecha: string }) : null;
  const reciente =
    previo?.huella === huella && Date.now() - new Date(previo.fecha).getTime() < 7 * DIA_MS;
  let avisado = false;
  if (emailEnabled && !reciente) {
    try {
      await enviarCorreo(process.env.CONTENT_ALERT_EMAIL || `hola@${site.domain}`, {
        subject: "SeViveLa necesita contenido",
        html: `<p>Revisión automática del sitio:</p><ul>${problemas
          .map((p) => `<li>${p.texto}</li>`)
          .join("")}</ul><p>Se carga desde ${site.url}/studio. Este aviso se repite como máximo una vez por semana.</p>`,
      });
      await guardarConfig(CLAVE, JSON.stringify({ huella, fecha: new Date().toISOString() }));
      avisado = true;
    } catch (err) {
      console.error("[cron salud-contenido] correo falló:", err);
    }
  }
  return NextResponse.json({ ok: true, problemas: problemas.map((p) => p.texto), avisado });
}
