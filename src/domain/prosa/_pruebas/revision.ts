/** Ayudas para probar una regla sola. */
import type { Hallazgo } from '../documento.ts';
import type { Regla } from '../regla.ts';
import { revisar } from '../revisar.ts';
import type { BloqueDePrueba } from './documentos.ts';
import { documento } from './documentos.ts';

type Entrada = string | BloqueDePrueba;

export function hallazgosDe(regla: Regla, ...bloques: readonly Entrada[]): Hallazgo[] {
  return revisar(documento(...bloques), { reglas: [regla] });
}

/** Lo que ha señalado la regla, con los blancos simplificados. */
export function fragmentosDe(regla: Regla, ...bloques: readonly Entrada[]): string[] {
  return hallazgosDe(regla, ...bloques).map((hallazgo) => hallazgo.fragmento.replace(/\s+/gu, ' '));
}
