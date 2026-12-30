/**
 * El valor de una variable, escrito como hace falta en C para que el compilador guarde esos mismos bits.
 *
 * No sirve lo que haya tecleado el lector. La mesa entiende `65 504`, `−2,5` o los bits de un `float` en
 * hexadecimal, y C no: `float x = 0x01234567;` guarda el número 19 088 744.
 */
import { leer, maximo, minimo } from '../comun/bits.ts';
import { cifrasMasCortas, decodificar, FORMATOS, type FormatoFlotante } from '../comun/flotante.ts';
import { bitsDe, comoSeLee, patronEscrito, type Tipo } from './tipos.ts';

const MAYOR_CON_SIGNO = maximo(64, 'con-signo');
const MENOR_CON_SIGNO = minimo(64, 'con-signo');

function enteroEnC(valor: bigint, texto: string): string {
  const limpio = texto.replace(/[\s_]/gu, '');
  // En hexadecimal y en binario, si ya lo estaba. Lo que con signo es negativo se escribe como el número que es.
  if (/^0[xb]/iu.test(limpio) && valor >= 0n) return limpio.toLowerCase();
  // El 9223372036854775808 no cabe en un entero con signo, y `-9223372036854775808` es su opuesto.
  if (valor === MENOR_CON_SIGNO) return 'INT64_MIN';
  return `${valor}${valor > MAYOR_CON_SIGNO ? 'u' : ''}`;
}

/** Las cifras con un punto en su sitio o, si el número es muy grande o muy pequeño, con una potencia de diez. */
function decimalEnC(cifras: string, exponente: number): string {
  if (exponente < -5 || exponente > 15) return `${cifras.slice(0, 1)}.${cifras.slice(1) || '0'}e${exponente}`;
  if (exponente < 0) return `0.${'0'.repeat(-exponente - 1)}${cifras}`;
  return `${cifras.slice(0, exponente + 1).padEnd(exponente + 1, '0')}.${cifras.slice(exponente + 1) || '0'}`;
}

/** El decimal más corto que vuelve a esos bits. Sin la `f`, un `float` se redondearía dos veces. */
function realEnC(f: FormatoFlotante, patron: bigint): string | null {
  const { clase, signo } = decodificar(f, patron);
  const magnitud = patron & ~f.bitSigno;
  const menos = signo === 1 ? '-' : '';
  if (clase === 'nan') return magnitud === f.nan ? `${menos}NAN` : null;
  if (clase === 'infinito') return `${menos}INFINITY`;
  const sufijo = f === FORMATOS.binary32 ? 'f' : '';
  if (clase === 'cero') return `${menos}0.0${sufijo}`;
  const { cifras, exponente } = cifrasMasCortas(f, magnitud);
  return `${menos}${decimalEnC(cifras.toString().replace(/0+$/u, ''), exponente)}${sufijo}`;
}

/** Lo que va detrás del `=`; `null` si el texto no se entiende o si C no tiene cómo escribir ese valor. */
export function literalEnC(tipo: Tipo, texto: string): string | null {
  const patron = patronEscrito(tipo, texto);
  if (patron === null) return null;
  const como = comoSeLee(tipo);
  return typeof como === 'string'
    ? enteroEnC(leer(patron, bitsDe(tipo), como), texto)
    : realEnC(como, patron);
}
