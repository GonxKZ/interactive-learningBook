// node fichas.ts programa.l   las fichas de un programa de L
import { readFileSync } from 'node:fs';
import { claseDe, determiniza, minimiza, thompson } from './automata.ts';
import { leidas } from './reglas.ts';

export interface Ficha {
  clase: string;
  texto: string;
  linea: number;
  columna: number;
}
export class ErrorLexico extends Error {}

const afd = minimiza(determiniza(thompson(leidas())));

// region: corta
/** La ficha más larga que empieza en `i`, o nada. */
function siguiente(letras: string[], i: number) {
  let estado = 0;
  let mejor: { clase: string; fin: number } | null = null;
  for (let fin = i + 1; fin <= letras.length; fin++) {
    const otro = afd.tabla[estado]?.[claseDe(afd, letras[fin - 1] ?? '')];
    if (otro === null || otro === undefined) break;
    estado = otro;
    const clase = afd.finales[estado];
    if (clase) mejor = { clase, fin }; // vale, pero puede haber otra mayor
  }
  return mejor;
}
// endregion

// region: fichas
export function* fichasDe(programa: string): Generator<Ficha> {
  const letras = [...programa.normalize('NFC')];
  let [i, linea, columna] = [0, 1, 1];
  while (i < letras.length) {
    const ficha = siguiente(letras, i);
    if (ficha === null)
      throw new ErrorLexico(
        `línea ${linea}, columna ${columna}: ` +
          `ninguna ficha empieza por «${letras[i]}»`,
      );
    const trozo = letras.slice(i, ficha.fin);
    if (ficha.clase !== 'hueco')
      yield { clase: ficha.clase, texto: trozo.join(''), linea, columna };
    for (const letra of trozo)
      if (letra === '\n') [linea, columna] = [linea + 1, 1];
      else columna += 1;
    i = ficha.fin;
  }
}
// endregion

if (import.meta.main) {
  const [archivo = ''] = process.argv.slice(2);
  try {
    for (const f of fichasDe(readFileSync(archivo, 'utf8'))) {
      const sitio = `${f.linea}:${f.columna}`;
      console.log(sitio.padEnd(6) + f.clase.padEnd(11) + f.texto);
    }
  } catch (error) {
    if (!(error instanceof ErrorLexico)) throw error;
    console.log(error.message);
    process.exitCode = 1;
  }
}
