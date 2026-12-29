/**
 * ¿Quien envía el formulario es una persona? — SOLO SERVIDOR.
 *
 * Dos capas:
 *  1. Vercel BotID (invisible, sin llaves, activa siempre en Vercel).
 *  2. Cloudflare Turnstile (solo si están sus llaves).
 *
 * Si BotID falla por su cuenta (servicio caído, entorno local), se deja pasar:
 * un proveedor caído no puede costar registros. El honeypot y los límites por
 * IP siguen activos.
 *
 * Freno de mano: BOTID_MODO=observar en Vercel (y redeploy) registra los
 * rechazos en los logs sin bloquear a nadie.
 */
import "server-only";
import { checkBotId } from "botid/server";
import { verifyTurnstile } from "@/lib/server/turnstile";

const soloObservar = process.env.BOTID_MODO === "observar";
const TIEMPO_MAXIMO_MS = 4000;

async function pareceBot(): Promise<boolean> {
  let reloj: ReturnType<typeof setTimeout> | undefined;
  try {
    const veredicto = await Promise.race([
      checkBotId(),
      new Promise<never>((_, rechazar) => {
        reloj = setTimeout(() => rechazar(new Error("timeout")), TIEMPO_MAXIMO_MS);
      }),
    ]);
    return veredicto.isBot;
  } catch (err) {
    console.error("[botid] verificación no disponible, se deja pasar:", err);
    return false;
  } finally {
    clearTimeout(reloj);
  }
}

/** true = el envío puede continuar. `form` solo identifica la ruta en los logs. */
export async function verificarHumano(
  form: string,
  turnstileToken: string | undefined,
  ip: string | null
): Promise<boolean> {
  if (await pareceBot()) {
    // Sin IP ni datos personales en el log.
    console.warn(`[botid] ${soloObservar ? "observado" : "rechazado"}: ${form}`);
    if (!soloObservar) return false;
  }
  return verifyTurnstile(turnstileToken, ip);
}
