// node antes.ts 'sentencias' 'lo que tiene que ser verdad después'
// Aplica el axioma de la asignación, de la última sentencia a la primera.
import type { Nodo } from './arbol.ts';
import { leeExpresion, leeSentencias } from './lee.ts';
import { comoSentencia, comoTexto } from './texto.ts';

// region: pon
/** La misma expresión, con `e` en todos los sitios donde ponía `nombre`. */
export function pon(donde: Nodo, nombre: string, e: Nodo): Nodo {
  if (donde.clase === 'nombre') return donde.texto === nombre ? e : donde;
  return { ...donde, hijos: donde.hijos.map((h) => pon(h, nombre, e)) };
}
// endregion

const [programa = '', despues = ''] = process.argv.slice(2);
if (process.argv[1]?.endsWith('antes.ts')) {
  let condicion = leeExpresion(despues);
  const lineas = [`${''.padEnd(16)}${comoTexto(condicion)}`];
  // region: hacia-atras
  for (const s of leeSentencias(programa).toReversed()) {
    const [e] = s.hijos;
    if (s.clase !== 'asigna' || e === undefined)
      throw new Error('solo asignaciones');
    condicion = pon(condicion, s.texto, e);
    lineas.push(`${comoSentencia(s).padEnd(16)}${comoTexto(condicion)}`);
  }
  // endregion
  for (const linea of lineas) console.log(linea);
}
