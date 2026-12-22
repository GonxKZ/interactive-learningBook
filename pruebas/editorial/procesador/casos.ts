/**
 * Los mismos casos que `valores.c`, calculados con el código del libro. Cada línea tiene que salir idéntica a
 * la que escribe el procesador.
 */
import { createHash } from 'node:crypto';
import { corto, decodificar, exacto, redondear } from '#dominio/explicaciones/bytes/coma-flotante.ts';
import { leerDecimal } from '#dominio/explicaciones/bytes/decimal.ts';
import { ENTEROS, esEntero, esFlotante, FLOTANTES } from '#dominio/explicaciones/bytes/formatos.ts';
import type { TipoDeBytes } from '#dominio/explicaciones/bytes/formatos.ts';
import { bytesDeTexto } from '#dominio/explicaciones/bytes/texto.ts';
import { leerPatron, patronDe } from '#dominio/explicaciones/bytes/valores.ts';

const recortar = (valor: bigint) => BigInt.asUintN(64, valor);

/** splitmix64, con la semilla de `valores.c`. */
function azar(): () => bigint {
  let estado = 0x1954n;
  return () => {
    estado = recortar(estado + 0x9e3779b97f4a7c15n);
    let z = recortar((estado ^ (estado >> 30n)) * 0xbf58476d1ce4e5b9n);
    z = recortar((z ^ (z >> 27n)) * 0x94d049bb133111ebn);
    return z ^ (z >> 31n);
  };
}

/** Los bytes de un patrón como están en la memoria de este procesador: el de menos peso, primero. */
function enMemoria(patron: bigint, anchura: number): string {
  const bytes = patron
    .toString(16)
    .padStart(anchura / 4, '0')
    .match(/../gu);
  return (bytes ?? []).reverse().join('');
}

/** «1.4e-45», como lo escribe `printf` con `%e`: una cifra antes del punto y el exponente con dos. */
function comoPrintf(escrito: string): string {
  const [, signo = '', enteras = '', decimales = '', exponente = '0'] =
    /^(-?)(\d+)(?:\.(\d+))?(?:e([+-]\d+))?$/u.exec(escrito) ?? [];
  const cifras = `${enteras}${decimales}`;
  const primera = cifras.search(/[1-9]/u);
  if (primera === -1) return `${signo}0e+00`;
  const orden = enteras.length - 1 - primera + Number(exponente);
  const [cabeza = '', ...resto] = cifras.slice(primera).replace(/0+$/u, '');
  const e = `${orden < 0 ? '-' : '+'}${String(Math.abs(orden)).padStart(2, '0')}`;
  return `${signo}${cabeza}${resto.length === 0 ? '' : `.${resto.join('')}`}e${e}`;
}

function* deEnteros(tipo: keyof typeof ENTEROS, siguiente: () => bigint): Generator<string> {
  const { anchura } = ENTEROS[tipo];
  for (;;) {
    const crudo = siguiente();
    const patron = BigInt.asUintN(anchura, crudo >> (siguiente() % 64n));
    const { valor } = leerPatron(tipo, { bits: patron, anchura });
    const vuelta = patronDe(tipo, valor);
    if (!('bits' in vuelta) || vuelta.bits !== patron) throw new Error(`${tipo}: ${valor} no vuelve`);
    yield `${valor} ${enMemoria(patron, anchura)}`;
  }
}

function* deFlotantes(tipo: keyof typeof FLOTANTES, siguiente: () => bigint): Generator<string> {
  const formato = FLOTANTES[tipo];
  const anchura = 1 + formato.exponente + formato.fraccion;
  for (;;) {
    const patron = BigInt.asUintN(anchura, siguiente());
    const { clase, negativo, mantisa, exponente } = decodificar(patron, formato);
    const cifras =
      clase === 'nan' || clase === 'infinito'
        ? 'sin cifras'
        : [corto(patron, formato), `${negativo ? '-' : ''}${exacto(mantisa, exponente, 2000)}`]
            .map(comoPrintf)
            .join(' ');
    const crudo = siguiente();
    const cifrasEscritas = crudo >> (siguiente() % 64n);
    const escrito = `${cifrasEscritas}e${(siguiente() % 100n) - 60n}`;
    const decimal = leerDecimal(escrito);
    if (decimal === null) throw new Error(escrito);
    const redondeado = enMemoria(redondear(decimal, formato), anchura);
    yield `${cifras} ${enMemoria(patron, anchura)} ${escrito} ${redondeado}`;
  }
}

function* deTexto(tipo: 'utf8' | 'utf16', siguiente: () => bigint): Generator<string> {
  for (;;) {
    const crudo = siguiente() & 0x1fffffn;
    const codigo = Number(crudo >> (siguiente() % 21n));
    if (codigo === 0 || codigo > 0x10ffff || (codigo >= 0xd800 && codigo <= 0xdfff)) continue;
    const bytes = bytesDeTexto(tipo, String.fromCodePoint(codigo)) ?? [];
    // En UTF-16, cada pareja de bytes va del revés.
    const enSuSitio = tipo === 'utf8' ? bytes : bytes.map((_, lugar) => bytes[lugar ^ 1] ?? 0);
    yield `${codigo.toString(16)} ${enSuSitio.map((byte) => byte.toString(16).padStart(2, '0')).join('')}`;
  }
}

export function lineas(tipo: TipoDeBytes, cuantas: number): readonly string[] {
  const siguiente = azar();
  const casos = esEntero(tipo)
    ? deEnteros(tipo, siguiente)
    : esFlotante(tipo)
      ? deFlotantes(tipo, siguiente)
      : deTexto(tipo, siguiente);
  return casos.take(cuantas).toArray();
}

export const huella = (todas: readonly string[]): string =>
  createHash('sha256')
    .update(todas.map((linea) => `${linea}\n`).join(''))
    .digest('hex');
