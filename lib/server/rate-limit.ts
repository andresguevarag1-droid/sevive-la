/**
 * Límite de intentos por IP (ventana deslizante de 10 minutos).
 *
 * Con Upstash configurado, la cuenta es global. Sin Upstash, la lleva cada
 * instancia en memoria: frena ráfagas y fuerza bruta desde una misma IP, pero
 * no es exacta (las instancias no comparten la cuenta). Antes, sin Upstash no
 * había ningún límite.
 */
import "server-only";
import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";

const VENTANA_MS = 10 * 60 * 1000;

/**
 * Los operadores móviles ponen a muchas personas detrás de una misma IP: el
 * tope de los formularios tiene que aguantar un pico de pauta.
 */
const LIMITE_FORMULARIO = 30;
const LIMITES: Record<string, number> = {
  // El staff de un local canjea desde el mismo wifi durante un evento.
  canje: 60,
  // Panel interno: frena a quien intente adivinar la clave.
  admin: 30,
};
const limiteDe = (form: string) => LIMITES[form] ?? LIMITE_FORMULARIO;

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;
const redis = url && token ? new Redis({ url, token }) : null;
const limitadores = new Map<number, Ratelimit>();

function limitador(redis: Redis, limite: number): Ratelimit {
  let l = limitadores.get(limite);
  if (!l) {
    l = new Ratelimit({
      redis,
      limiter: Ratelimit.slidingWindow(limite, "10 m"),
      prefix: "sevivela:rl",
    });
    limitadores.set(limite, l);
  }
  return l;
}

/* ── Respaldo en memoria ── */

const MAX_CLAVES = 5000;
const intentos = new Map<string, number[]>();

function permitirEnMemoria(clave: string, limite: number): boolean {
  const ahora = Date.now();
  const recientes = (intentos.get(clave) ?? []).filter((t) => ahora - t < VENTANA_MS);
  const permitido = recientes.length < limite;
  if (permitido) recientes.push(ahora);
  // Reinsertar deja la clave al final: al llenarse se descarta la más vieja.
  intentos.delete(clave);
  intentos.set(clave, recientes);
  if (intentos.size > MAX_CLAVES) {
    const masVieja = intentos.keys().next().value;
    if (masVieja !== undefined) intentos.delete(masVieja);
  }
  return permitido;
}

export async function checkRateLimit(
  form: string,
  ip: string | null
): Promise<{ allowed: boolean }> {
  const clave = `${form}:${ip ?? "sin-ip"}`;
  const limite = limiteDe(form);
  if (redis) {
    try {
      const { success } = await limitador(redis, limite).limit(clave);
      return { allowed: success };
    } catch (err) {
      console.error("[rate-limit] fallo consultando Upstash, sigue en memoria:", err);
    }
  }
  return { allowed: permitirEnMemoria(clave, limite) };
}
