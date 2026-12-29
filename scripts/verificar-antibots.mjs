/** Toda ruta con verificarHumano() tiene que estar en RUTAS_PROTEGIDAS, y al revés. */
import { readFileSync, readdirSync } from "node:fs";

const lista = new Set(
  [...readFileSync("lib/rutas-protegidas.ts", "utf8").matchAll(/"(\/api\/[^"]+)"/g)].map((m) => m[1])
);
const usadas = new Set(
  readdirSync("app/api", { recursive: true })
    .filter((f) => f.endsWith("route.ts"))
    .filter((f) => readFileSync(`app/api/${f}`, "utf8").includes("verificarHumano("))
    .map((f) => `/api/${f.replace(/\/route\.ts$/, "")}`)
);
const faltan = [...usadas].filter((r) => !lista.has(r));
const sobran = [...lista].filter((r) => !usadas.has(r));
if (faltan.length || sobran.length) {
  console.error("Anti-bots desalineado.", { faltanEnLaLista: faltan, sinVerificacion: sobran });
  process.exit(1);
}
console.log(`Anti-bots alineado: ${usadas.size} rutas.`);
