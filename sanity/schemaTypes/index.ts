import type { SchemaTypeDefinition } from "sanity";
import { cronica } from "./cronica";
import { reel } from "./reel";
import { evento } from "./evento";
import { beneficio } from "./beneficio";
import { lugar } from "./lugar";
import { galeria } from "./galeria";
import { dinamica } from "./dinamica";
import { campana } from "./campana";
import { aviso } from "./aviso";
import { transmision } from "./transmision";
import { capitulo } from "./capitulo";
import { temporada } from "./temporada";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [cronica, reel, evento, beneficio, lugar, galeria, dinamica, campana, aviso, transmision, capitulo, temporada],
};
