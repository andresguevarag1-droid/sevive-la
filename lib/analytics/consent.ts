/**
 * Consentimiento de cookies (D4, Ley 8968) — SOLO CLIENTE.
 * - Lo esencial y la medición sin cookies (Vercel Analytics) corren siempre.
 * - ANALÍTICA (PostHog + atribución de origen): solo con un "sí" explícito.
 * - PUBLICIDAD (píxel de Meta): permiso APARTE, también con "sí" explícito.
 * Se guarda versión + fecha + decisión; cambiar VERSION re-pregunta a todos.
 */
export const CONSENT_VERSION = "v3";
const CLAVE = `sv_consent_${CONSENT_VERSION}`;
/** Decisiones de versiones anteriores: ya no valen y se borran al decidir. */
const CLAVES_VIEJAS = ["sv_consent_v1", "sv_consent_v2"];
/** Evento que dispara el banner al decidir (lo escucha la capa de analítica). */
export const CONSENT_EVENT = "sv-consent";

export type Decision = { analitica: boolean; publicidad: boolean };

export type Consentimiento = Decision & {
  fecha: string;
  version: string;
};

export function getConsentimiento(): Consentimiento | null {
  try {
    const raw = localStorage.getItem(CLAVE);
    return raw ? (JSON.parse(raw) as Consentimiento) : null;
  } catch {
    return null;
  }
}

export function setConsentimiento(decision: Decision): void {
  const valor: Consentimiento = {
    analitica: decision.analitica,
    publicidad: decision.publicidad,
    fecha: new Date().toISOString(),
    version: CONSENT_VERSION,
  };
  try {
    localStorage.setItem(CLAVE, JSON.stringify(valor));
    for (const vieja of CLAVES_VIEJAS) localStorage.removeItem(vieja);
  } catch {
    /* sin memoria local */
  }
  window.dispatchEvent(new CustomEvent(CONSENT_EVENT, { detail: valor }));
}

/** Borra la decisión: el aviso vuelve a aparecer en la próxima carga. */
export function olvidarConsentimiento(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    /* sin memoria local */
  }
}
