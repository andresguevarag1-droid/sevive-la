/**
 * Formularios públicos con verificación anti-bots invisible (Vercel BotID).
 * Esta lista la usan el navegador (instrumentation-client.ts) y las pruebas.
 *
 * ⚠️ Toda ruta que llame a verificarHumano() TIENE que estar aquí: si falta,
 * el navegador no manda la prueba y el servidor rechaza a personas reales.
 */
export const RUTAS_PROTEGIDAS = [
  "/api/subscribe",
  "/api/participar",
  "/api/dinamica",
  "/api/interes-evento",
  "/api/agenda/respaldar",
  "/api/agenda/recuperar",
  "/api/beneficio/reclamar",
  "/api/marcas/contacto",
  "/api/publicar-evento",
] as const;
