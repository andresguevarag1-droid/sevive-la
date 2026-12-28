/**
 * Textos de consentimiento (Ley 8968, Costa Rica) — fuente de verdad única.
 * El MISMO texto que ve la persona en el formulario es el que se guarda en
 * `consents.consent_text` con su versión. Si se cambia una palabra del texto,
 * hay que subir la versión.
 *
 * Este archivo NO importa nada de servidor: se usa tanto en componentes
 * cliente (para mostrar el texto) como en route handlers (para registrarlo).
 */

export type ConsentDefinition = {
  /** Propósito registrado en la tabla `consents`. */
  purpose: string;
  /** Versión del texto (subir al cambiar el texto). */
  version: string;
  /** Texto EXACTO mostrado junto al checkbox (nunca premarcado). */
  text: string;
};

export const CONSENT_NEWSLETTER: ConsentDefinition = {
  purpose: "newsletter",
  version: "2026-08-01.v1",
  text: "Acepto que SeViveLa trate mis datos personales (correo electrónico y nombre) para enviarme su boletín con contenido y beneficios, según su Política de Privacidad. Puedo darme de baja en cualquier momento.",
};

/**
 * Consentimiento de participación en CAMPAÑA (dinámicas tipo Latin Grammys,
 * Connecturday × Levi's, etc.). El envío de comunicaciones de marketing va
 * SEPARADO en `consentParticipacionMarketing` (checkbox propio, opcional).
 */
export function consentParticipacion(slug: string): ConsentDefinition {
  return {
    // Purpose propio: no colisiona con consentDinamica (texto/versión distintos).
    purpose: `campana:${slug}`,
    version: "2026-09-v2",
    text: "Autorizo a SeViveLa a tratar mis datos personales (correo, nombre, residencia y teléfono) para gestionar mi participación en esta dinámica, conforme a su Política de Privacidad y a las bases de la dinámica. Puedo solicitar la eliminación de mis datos cuando quiera.",
  };
}

/**
 * Autorización SEPARADA y opcional para recibir comunicaciones de marketing
 * (checkbox propio, nunca premarcado, revocable en cualquier momento —
 * distinta del consentimiento de participación de arriba).
 */
export function consentParticipacionMarketing(slug: string): ConsentDefinition {
  return {
    purpose: `campana-marketing:${slug}`,
    version: "2026-09-v1",
    text: "Autorizo a SeViveLa a usar mis datos de contacto para enviarme información sobre eventos, experiencias, promociones, concursos y beneficios. Puedo retirar esta autorización cuando quiera.",
  };
}

/** Consentimiento al reclamar un cupón de beneficio; el purpose lleva el slug. */
export function consentBeneficio(slug: string): ConsentDefinition {
  return {
    purpose: `beneficio:${slug}`,
    version: "2026-08-02.v1",
    text: "Acepto que SeViveLa trate mis datos personales (correo electrónico) para emitirme este cupón, medir su canje y enviarme información de beneficios similares, según su Política de Privacidad. Puedo darme de baja en cualquier momento.",
  };
}

/** Consentimiento del respaldo de "Mi agenda" por correo. */
export const CONSENT_AGENDA: ConsentDefinition = {
  purpose: "agenda",
  version: "2026-08-04.v1",
  text: "Acepto que SeViveLa trate mis datos personales (correo electrónico y mis eventos guardados) para respaldar mi agenda y avisarme sobre esos planes, según su Política de Privacidad. Puedo darme de baja en cualquier momento.",
};

/** Consentimiento de interés en un evento: próxima edición (evento pasado o
 *  crónica de cobertura) o novedades (evento futuro, lista de aviso). */
export function consentInteresEvento(
  slug: string,
  tipo: "evento" | "cronica" | "proximo" = "evento"
): ConsentDefinition {
  if (tipo === "proximo") {
    return {
      purpose: `evento-proximo:${slug}`,
      version: "2026-08-06.v1",
      text: "Acepto que SeViveLa trate mis datos personales (correo electrónico y nombre) para avisarme novedades de este evento y planes similares, según su Política de Privacidad. Puedo darme de baja en cualquier momento.",
    };
  }
  return {
    purpose: `${tipo}:${slug}`,
    version: "2026-08-04.v1",
    text: "Acepto que SeViveLa trate mis datos personales (correo electrónico y nombre) para avisarme sobre próximas ediciones de este evento y planes similares, según su Política de Privacidad. Puedo darme de baja en cualquier momento.",
  };
}

/** Consentimiento del formulario B2B "Para marcas" (lead comercial):
 *  también son datos personales de una persona de contacto (Ley 8968). */
export const CONSENT_MARCAS: ConsentDefinition = {
  purpose: "marcas-b2b",
  version: "2026-08-06.v1",
  text: "Acepto que SeViveLa trate estos datos de contacto (nombre, correo y teléfono) para responder mi consulta comercial y darle seguimiento, según su Política de Privacidad. Puedo pedir su eliminación en cualquier momento.",
};

/** Consentimiento de "Publicá tu evento": datos de quien envía el evento. */
export const CONSENT_PUBLICAR_EVENTO: ConsentDefinition = {
  purpose: "publicar-evento",
  version: "2026-12-28.v1",
  text: "Acepto que SeViveLa trate mis datos de contacto (nombre, correo y teléfono) para revisar el evento que envío y coordinar su publicación, según su Política de Privacidad. Puedo pedir su eliminación en cualquier momento.",
};

/** Consentimiento de participación en dinámica; el purpose lleva el slug. */
export function consentDinamica(slug: string): ConsentDefinition {
  return {
    purpose: `dinamica:${slug}`,
    version: "2026-08-01.v1",
    text: "Acepto que SeViveLa trate mis datos personales (nombre, correo electrónico y teléfono) para gestionar mi participación en esta dinámica, contactarme si resulto ganador(a) y enviarme información relacionada, según su Política de Privacidad y las bases de la dinámica. La participación es gratuita y puedo solicitar la eliminación de mis datos en cualquier momento.",
  };
}
