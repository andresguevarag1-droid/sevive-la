/**
 * Verificación anti-bots invisible (Vercel BotID, nivel básico): agrega una
 * prueba a los envíos de formularios. Sin captcha ni pasos extra. El reto se
 * sirve desde el propio dominio, así que no abre la CSP a terceros.
 *
 * BotID espera su reto SIN límite de tiempo y, si el script no carga, cancela
 * el envío. Aquí se le pone un tope: pasado ese tiempo el formulario sale sin
 * prueba y decide el servidor (que deja pasar si BotID está caído). El envío
 * nunca se duplica: cada intento lleva una marca.
 */
import { initBotId } from "botid/client/core";
import { RUTAS_PROTEGIDAS } from "@/lib/rutas-protegidas";

const ESPERA_MAXIMA_MS = 6000;

type Marca = { enviado: boolean; vencido: boolean };
type InitMarcado = RequestInit & { svMarca?: Marca };

const nativo = window.fetch.bind(window);

// BotID envuelve este fetch: aquí se sabe si el envío real ya salió.
window.fetch = (input, init?: InitMarcado) => {
  const marca = init?.svMarca;
  if (!marca) return nativo(input, init);
  if (marca.vencido) return Promise.reject(new Error("envío ya resuelto"));
  marca.enviado = true;
  return nativo(input, init);
};

initBotId({
  protect: RUTAS_PROTEGIDAS.map((path) => ({ path, method: "POST" })),
});

const conPrueba = window.fetch;
const protegidas: readonly string[] = RUTAS_PROTEGIDAS;

window.fetch = (input, init) => {
  if (typeof input !== "string" || !protegidas.includes(input)) {
    return conPrueba(input, init);
  }
  const marca: Marca = { enviado: false, vencido: false };
  return new Promise<Response>((resolver, rechazar) => {
    const sinPrueba = () => {
      if (marca.enviado || marca.vencido) return;
      marca.vencido = true;
      nativo(input, init).then(resolver, rechazar);
    };
    const reloj = setTimeout(sinPrueba, ESPERA_MAXIMA_MS);
    conPrueba(input, { ...init, svMarca: marca } as InitMarcado).then(
      (res) => {
        clearTimeout(reloj);
        resolver(res);
      },
      (err) => {
        clearTimeout(reloj);
        // Falló el envío real (sin conexión): no se reintenta.
        if (marca.enviado) rechazar(err);
        else sinPrueba();
      }
    );
  });
};
