/**
 * Cuatro bytes de memoria y su tipo efectivo, según C23 §6.5.1, párrafos 6 y 7.
 *
 * Los bytes se guardan como en x86-64, con el menos significativo primero. Después de un acceso
 * prohibido la norma ya no dice nada del programa. Aquí se sigue enseñando qué hay en los bytes, que es
 * lo que leería una máquina que hiciera cada sentencia tal como está escrita.
 */
import { permisoEnC } from './tipos.ts';
import type { Permiso } from './tipos.ts';

/** Las maneras de mirar los cuatro bytes. `unsigned-char` los mira de uno en uno. */
export const VISTAS = ['int', 'unsigned', 'float', 'unsigned-char'] as const;
export type Vista = (typeof VISTAS)[number];

export type Sitio =
  | { readonly clase: 'declarado'; readonly tipo: Vista }
  /** Lo que da `malloc`, que no tiene tipo declarado. */
  | { readonly clase: 'pedido' };

export type Operacion =
  | { readonly clase: 'escribir'; readonly como: Vista; readonly valor: number }
  | { readonly clase: 'leer'; readonly como: Vista }
  /** `memcpy` desde una variable de tipo `desde` que vale `valor`. */
  | { readonly clase: 'copiar'; readonly desde: Vista; readonly valor: number };

/** `null` en un byte que nadie ha escrito. */
export type Bytes = readonly [number | null, number | null, number | null, number | null];

export interface Acceso {
  readonly operacion: Operacion;
  /** El tipo efectivo del objeto para este acceso. */
  readonly efectivo: Vista;
  readonly permiso: Permiso;
  /** Lo leído, en el tipo con el que se lee; `null` si no se leyó o si faltaba algún byte por escribir. */
  readonly leido: string | null;
}

export interface Memoria {
  readonly sitio: Sitio;
  readonly bytes: Bytes;
  readonly efectivo: Vista | null;
  readonly accesos: readonly Acceso[];
  /** Qué acceso rompió la regla primero, contando desde cero. */
  readonly primeraRota: number | null;
}

export function vacia(sitio: Sitio): Memoria {
  return {
    sitio,
    bytes: [null, null, null, null],
    efectivo: sitio.clase === 'declarado' ? sitio.tipo : null,
    accesos: [],
    primeraRota: null,
  };
}

/** Los cuatro bytes de un valor. Como `unsigned char` solo se escribe el primero. */
function bytesDe(vista: Vista, valor: number, antes: Bytes): Bytes {
  if (vista === 'unsigned-char') return [valor & 0xff, antes[1], antes[2], antes[3]];
  const datos = new DataView(new ArrayBuffer(4));
  if (vista === 'float') datos.setFloat32(0, valor, true);
  else datos.setUint32(0, valor >>> 0, true);
  return [datos.getUint8(0), datos.getUint8(1), datos.getUint8(2), datos.getUint8(3)];
}

/** Un `float` con seis cifras, como lo escribe `printf` con `%g`, y con coma. */
function floatEnTexto(valor: number): string {
  if (Object.is(valor, -0)) return '-0';
  return String(Number(valor.toPrecision(6))).replace('.', ',');
}

const enHexadecimal = (numero: number, cifras: number): string => numero.toString(16).padStart(cifras, '0');

export function enTexto(vista: Vista, bytes: readonly [number, number, number, number]): string {
  const datos = new DataView(Uint8Array.from(bytes).buffer);
  switch (vista) {
    case 'int':
      return String(datos.getInt32(0, true));
    case 'unsigned':
      return `0x${enHexadecimal(datos.getUint32(0, true), 8)}`;
    case 'float':
      return floatEnTexto(datos.getFloat32(0, true));
    case 'unsigned-char':
      return bytes.map((byte) => enHexadecimal(byte, 2)).join(' ');
  }
}

function leerComo(vista: Vista, [a, b, c, d]: Bytes): string | null {
  if (a === null || b === null || c === null || d === null) return null;
  return enTexto(vista, [a, b, c, d]);
}

/** El tipo que deja una escritura en un objeto sin tipo declarado; `null` si no le da ninguno. */
function tipoQueDeja(operacion: Operacion): Vista | null {
  if (operacion.clase === 'copiar') return operacion.desde;
  return operacion.clase === 'escribir' && operacion.como !== 'unsigned-char' ? operacion.como : null;
}

export function acceder(memoria: Memoria, operacion: Operacion): Memoria {
  const { sitio, accesos } = memoria;
  // `memcpy` copia como si el objeto fuera un array de caracteres, así que su acceso siempre vale.
  const como = operacion.clase === 'copiar' ? 'unsigned-char' : operacion.como;
  const nuevo = sitio.clase === 'pedido' ? tipoQueDeja(operacion) : null;
  // Sin tipo declarado y sin escrituras previas, el tipo efectivo es el de la expresión que accede.
  const efectivo = nuevo ?? memoria.efectivo ?? como;
  const permiso = permisoEnC(efectivo, como);
  const bytes =
    operacion.clase === 'leer'
      ? memoria.bytes
      : bytesDe(
          operacion.clase === 'copiar' ? operacion.desde : operacion.como,
          operacion.valor,
          memoria.bytes,
        );
  const acceso: Acceso = {
    operacion,
    efectivo,
    permiso,
    leido: operacion.clase === 'leer' ? leerComo(operacion.como, bytes) : null,
  };
  return {
    sitio,
    bytes,
    efectivo: nuevo ?? memoria.efectivo,
    accesos: [...accesos, acceso],
    primeraRota: memoria.primeraRota ?? (permiso.permitido ? null : accesos.length),
  };
}
