/**
 * Cron de capítulos (lunes y martes, 11:00 CR): los videos nuevos del
 * canal de YouTube de SeViveLa entran solos a /capitulos.
 * Lee el feed RSS PÚBLICO del canal (sin API keys ni cuotas), crea un
 * doc `capitulo` por video nuevo (_id determinístico: idempotente) y
 * refresca la página. El lunes sube el show de la semana; el martes es
 * la pasada de respaldo por si el video se subió tarde.
 * El canal es público: YOUTUBE_CHANNEL_ID solo hace falta si cambia.
 * Duerme sin SANITY_API_WRITE_TOKEN.
 */
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { cronAutorizado } from "@/lib/server/cron-auth";
import {
  escrituraSanityHabilitada,
  getWriteClient,
} from "@/lib/server/sanity-escritura";
import { leerConfig, guardarConfig } from "@/lib/server/config-app";

export const runtime = "nodejs";
export const maxDuration = 120;

/** Canal oficial del show (youtube.com/@sevivelatam). */
const CANAL_OFICIAL = "UC50DjMV5fWTizpXua2lF-2w";

/** Dos subidas con el mismo número en esta ventana son el MISMO programa
 *  resubido; más separadas, es otra temporada que reinició la numeración. */
const VENTANA_RESUBIDA_MS = 21 * 86400000;

const ENTIDADES: Record<string, string> = {
  "&amp;": "&",
  "&lt;": "<",
  "&gt;": ">",
  "&quot;": '"',
  "&#39;": "'",
};
const limpiarXml = (t: string) =>
  t.replace(/&(?:amp|lt|gt|quot|#39);/g, (m) => ENTIDADES[m] ?? m).trim();

/** "SEVIVELA 016" → 16. */
function numeroDeTitulo(titulo: string): number | undefined {
  const n = Number(titulo.match(/\b0*(\d{1,3})\b/)?.[1]);
  return Number.isInteger(n) && n > 0 ? n : undefined;
}

/** El canal titula "SEVIVELA 016" y cuenta el tema en la primera línea de la
 *  descripción ("SeViveLa P16 | Navidad a la tica…"): de ahí sale el título. */
function temaDeDescripcion(descripcion: string): string | undefined {
  for (const linea of descripcion.split("\n").slice(0, 4)) {
    const limpia = linea
      .replace(/[*#®]|\p{Extended_Pictographic}|\uFE0F/gu, "")
      .replace(/\s+/g, " ")
      .trim();
    // Saludos y muletillas ("¡Hoy en SeViveLa!…") no dicen de qué trata.
    if (/^[¡!]?\s*(hoy en|tenemos|bienvenid|sevivela presenta|celebramos)/i.test(limpia)) continue;
    const ultima = limpia.split("|").pop()?.trim() ?? "";
    if (ultima.length >= 12 && !/^(sevivela|episodio|programa)\b.{0,8}$/i.test(ultima)) {
      return ultima.length > 100 ? `${ultima.slice(0, 97).trimEnd()}…` : ultima;
    }
  }
  return undefined;
}

/**
 * Acepta el ID (UC…), el @handle o la URL completa del canal. El handle
 * se resuelve una vez contra la página pública del canal y el ID queda
 * cacheado en app_config.
 */
async function resolverCanal(valor: string): Promise<string | null> {
  const limpio = valor.trim();
  if (/^UC[0-9A-Za-z_-]{20,}$/.test(limpio)) return limpio;
  const handle = `@${limpio
    .replace(/^https?:\/\/(www\.)?youtube\.com\//i, "")
    .replace(/^@/, "")
    .split(/[/?#]/)[0]}`;
  const claveCache = `youtube_channel_id_${handle.toLowerCase()}`;
  const cacheado = await leerConfig(claveCache);
  if (cacheado) return cacheado;
  const res = await fetch(`https://www.youtube.com/${handle}`, {
    headers: { "User-Agent": "Mozilla/5.0 (SeViveLa cron capitulos)" },
  });
  if (!res.ok) return null;
  const html = await res.text();
  const id =
    html.match(/"channelId":"(UC[0-9A-Za-z_-]{22})"/)?.[1] ??
    html.match(/channel_id=(UC[0-9A-Za-z_-]{22})/)?.[1] ??
    null;
  if (id) await guardarConfig(claveCache, id);
  return id;
}

export async function GET(req: Request) {
  if (!cronAutorizado(req)) {
    return NextResponse.json({ ok: false, error: "No autorizado." }, { status: 401 });
  }
  if (!escrituraSanityHabilitada) {
    return NextResponse.json({
      ok: true,
      estado: "dormido",
      motivo: "Falta SANITY_API_WRITE_TOKEN en Vercel.",
    });
  }
  const configurado = process.env.YOUTUBE_CHANNEL_ID || CANAL_OFICIAL;
  const canal = await resolverCanal(configurado);
  if (!canal) {
    return NextResponse.json(
      {
        ok: false,
        error: `No se pudo resolver el canal "${configurado}": revisá el @handle o usá el ID UC….`,
      },
      { status: 502 }
    );
  }

  const res = await fetch(
    `https://www.youtube.com/feeds/videos.xml?channel_id=${encodeURIComponent(canal)}`,
    { headers: { "User-Agent": "SeViveLa/1.0 (cron capitulos)" } }
  );
  if (!res.ok) {
    return NextResponse.json(
      { ok: false, error: `YouTube respondió ${res.status} (¿YOUTUBE_CHANNEL_ID correcto?).` },
      { status: 502 }
    );
  }
  const xml = await res.text();

  // Parseo liviano del feed Atom (sin dependencias): una entrada por video.
  const entradas = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
    videoId: e.match(/<yt:videoId>([^<]+)<\/yt:videoId>/)?.[1] ?? "",
    titulo: limpiarXml(e.match(/<title>([^<]*)<\/title>/)?.[1] ?? ""),
    descripcion: limpiarXml(
      e.match(/<media:description>([\s\S]*?)<\/media:description>/)?.[1] ?? ""
    ),
    publicado: e.match(/<published>([^<]+)<\/published>/)?.[1] ?? "",
  }));
  const videos = entradas.filter((v) => v.videoId && v.titulo);

  const db = getWriteClient()!;
  const [existentes, temporadas] = await Promise.all([
    db.fetch<{ url?: string; numero?: number; fecha?: string }[]>(
      /* groq */ `*[_type == "capitulo"]{ "url": youtubeUrl, numero, fecha }`
    ),
    db.fetch<{ numero: number; estreno: string }[]>(
      /* groq */ `*[_type == "temporada" && defined(estreno) && !(_id in path("drafts.**"))] | order(estreno desc){ numero, estreno }`
    ),
  ]);
  const yaEsta = (v: { videoId: string; publicado: string }, numero?: number) =>
    existentes.some(
      (c) =>
        c.url?.includes(v.videoId) ||
        (numero !== undefined &&
          c.numero === numero &&
          c.fecha !== undefined &&
          Math.abs(new Date(c.fecha).getTime() - new Date(v.publicado).getTime()) <
            VENTANA_RESUBIDA_MS)
    );

  const creados: string[] = [];
  const fallidos: { video: string; motivo: string }[] = [];
  for (const v of videos) {
    const numero = numeroDeTitulo(v.titulo);
    if (yaEsta(v, numero)) continue;
    const fecha = v.publicado || new Date().toISOString();
    const temporada = temporadas.find((t) => t.estreno <= fecha)?.numero ?? 1;
    const tema = temaDeDescripcion(v.descripcion);
    const titulo =
      numero === undefined
        ? v.titulo
        : `SeVive.La | Episodio ${String(numero).padStart(2, "0")}${tema ? `: ${tema}` : ""}`;
    try {
      await db.createIfNotExists({
        _id: `capitulo-yt-${v.videoId}`,
        _type: "capitulo",
        titulo: titulo.slice(0, 140),
        youtubeUrl: `https://www.youtube.com/watch?v=${v.videoId}`,
        fecha,
        temporada,
        ...(numero ? { numero } : {}),
      });
      existentes.push({ url: v.videoId, numero, fecha });
      creados.push(titulo);
    } catch (err) {
      fallidos.push({
        video: v.titulo,
        motivo: (err instanceof Error ? err.message : String(err)).slice(0, 300),
      });
    }
  }

  if (creados.length > 0) {
    revalidatePath("/capitulos");
    revalidatePath("/");
  }

  return NextResponse.json({
    ok: fallidos.length === 0,
    videosEnElFeed: videos.length,
    creados,
    yaExistian: videos.length - creados.length - fallidos.length,
    fallidos,
  });
}
