/**
 * Texto en UTF-8 y en UTF-16: qué bytes ocupa cada carácter y qué bits de esos bytes solo sirven para saber
 * dónde empieza. Al leer bytes cualesquiera, los que no forman ningún carácter se agrupan como manda
 * Unicode: hasta el primero que ya no podía ir ahí.
 */
import type { TipoDeTexto } from './formatos.ts';

/** Por qué unos bytes no forman ningún carácter. */
export type Motivo =
  | 'continuacion-suelta'
  | 'incompleto'
  | 'demasiado-largo'
  | 'sustituto'
  | 'fuera-de-unicode'
  | 'no-empieza-nada'
  | 'segunda-suelta'
  | 'primera-suelta';

export interface Tramo {
  /** El primer byte y cuántos son, contando el de más peso de cada unidad delante. */
  readonly desde: number;
  readonly cuantos: number;
  /** El punto de código, o `null` si estos bytes no forman ningún carácter. */
  readonly codigo: number | null;
  readonly motivo: Motivo | null;
  /** Por cada byte, los bits que solo marcan. Los demás son los del punto de código. */
  readonly marcas: readonly number[];
}

/** Las mitades de una pareja de UTF-16 no son caracteres por sí solas. */
const esMitad = (codigo: number) => codigo >= 0xd800 && codigo <= 0xdfff;

function enUtf8(codigo: number): readonly number[] {
  if (codigo < 0x80) return [codigo];
  const cuantos = codigo < 0x800 ? 2 : codigo < 0x10000 ? 3 : 4;
  return Array.from({ length: cuantos }, (_, lugar) => {
    const resto = codigo >> (6 * (cuantos - 1 - lugar));
    return lugar === 0 ? ((0xf00 >> cuantos) & 0xff) | resto : 0x80 | (resto & 0x3f);
  });
}

function enUtf16(codigo: number): readonly number[] {
  if (codigo < 0x10000) return [codigo >> 8, codigo & 0xff];
  const resto = codigo - 0x10000;
  return [0xd8 | (resto >> 18), (resto >> 10) & 0xff, 0xdc | ((resto >> 8) & 3), resto & 0xff];
}

/** Los bytes de un texto, cada unidad con su byte de más peso delante. `null` si lleva media pareja suelta. */
export function bytesDeTexto(tipo: TipoDeTexto, texto: string): readonly number[] | null {
  const codigos = Array.from(texto, (caracter) => caracter.codePointAt(0) ?? 0);
  return codigos.some(esMitad) ? null : codigos.flatMap(tipo === 'utf8' ? enUtf8 : enUtf16);
}

/** Por qué no vale lo que empieza por `primero`, si detrás va `segundo`. */
function motivoUtf8(primero: number, segundo: number | undefined): Motivo {
  if (primero < 0xc0) return 'continuacion-suelta';
  if (primero < 0xc2) return 'demasiado-largo';
  if (primero > 0xf7) return 'no-empieza-nada';
  if (primero > 0xf4) return 'fuera-de-unicode';
  if (segundo === undefined || segundo >> 6 !== 2) return 'incompleto';
  if ((primero === 0xe0 && segundo < 0xa0) || (primero === 0xf0 && segundo < 0x90)) return 'demasiado-largo';
  if (primero === 0xed && segundo >= 0xa0) return 'sustituto';
  return primero === 0xf4 && segundo >= 0x90 ? 'fuera-de-unicode' : 'incompleto';
}

function tramoUtf8(bytes: readonly number[], desde: number): Tramo {
  const primero = bytes[desde] ?? 0;
  const esperados =
    primero < 0x80 ? 1 : primero < 0xc2 || primero > 0xf4 ? 0 : primero < 0xe0 ? 2 : primero < 0xf0 ? 3 : 4;
  let cuantos = 1;
  let codigo = esperados === 1 ? primero : primero & (0x7f >> esperados);
  while (cuantos < esperados) {
    const siguiente = bytes[desde + cuantos] ?? 0;
    const conEste = (codigo << 6) | (siguiente & 0x3f);
    // El segundo byte ya delata una forma demasiado larga, media pareja o un código que no existe.
    const imposible =
      cuantos === 1 &&
      ((esperados === 3 && (conEste < 0x20 || (conEste >= 0x360 && conEste < 0x380))) ||
        (esperados === 4 && (conEste < 0x10 || conEste >= 0x110)));
    if (siguiente >> 6 !== 2 || imposible) break;
    codigo = conEste;
    cuantos += 1;
  }
  const valido = cuantos === esperados;
  return {
    desde,
    cuantos,
    codigo: valido ? codigo : null,
    motivo: valido ? null : motivoUtf8(primero, bytes[desde + 1]),
    marcas: Array.from({ length: cuantos }, (_, lugar) =>
      !valido ? 0 : lugar > 0 ? 0xc0 : esperados === 1 ? 0x80 : (0x7f80 >> esperados) & 0xff,
    ),
  };
}

function tramoUtf16(bytes: readonly number[], desde: number): Tramo {
  const unidad = (lugar: number) => ((bytes[lugar] ?? 0) << 8) | (bytes[lugar + 1] ?? 0);
  const primera = unidad(desde);
  if (!esMitad(primera)) return { desde, cuantos: 2, codigo: primera, motivo: null, marcas: [0, 0] };
  const segunda = unidad(desde + 2);
  if (primera >= 0xdc00 || segunda >> 10 !== 0x37) {
    const motivo = primera >= 0xdc00 ? 'segunda-suelta' : 'primera-suelta';
    return { desde, cuantos: 2, codigo: null, motivo, marcas: [0, 0] };
  }
  const codigo = 0x10000 + ((primera & 0x3ff) << 10) + (segunda & 0x3ff);
  return { desde, cuantos: 4, codigo, motivo: null, marcas: [0xfc, 0, 0xfc, 0] };
}

/** Reparte los bytes entre los caracteres que forman. */
export function tramos(tipo: TipoDeTexto, bytes: readonly number[]): readonly Tramo[] {
  const leidos: Tramo[] = [];
  let desde = 0;
  while (desde < bytes.length) {
    const tramo = tipo === 'utf8' ? tramoUtf8(bytes, desde) : tramoUtf16(bytes, desde);
    leidos.push(tramo);
    desde += tramo.cuantos;
  }
  return leidos;
}
