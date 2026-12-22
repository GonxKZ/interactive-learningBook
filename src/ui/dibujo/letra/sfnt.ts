/**
 * Tablas de un archivo de letra, venga como venga empaquetado.
 *
 * El dibujo mide sus rótulos al construir con la misma letra que el lector verá. Las letras del libro
 * llegan como WOFF2 (comprimidas con Brotli), WOFF (con zlib) o TrueType sin envolver; aquí se abren y
 * se devuelven sus tablas por nombre. Solo se leen las que hacen falta para medir texto, así que las
 * transformaciones de WOFF2 sobre `glyf` y `loca` no importan: esas tablas no se usan.
 */
import { brotliDecompressSync, inflateSync } from 'node:zlib';

export type Tablas = ReadonlyMap<string, DataView>;

const ETIQUETAS_WOFF2 = [
  'cmap',
  'head',
  'hhea',
  'hmtx',
  'maxp',
  'name',
  'OS/2',
  'post',
  'cvt ',
  'fpgm',
  'glyf',
  'loca',
  'prep',
  'CFF ',
  'VORG',
  'EBDT',
  'EBLC',
  'gasp',
  'hdmx',
  'kern',
  'LTSH',
  'PCLT',
  'VDMX',
  'vhea',
  'vmtx',
  'BASE',
  'GDEF',
  'GPOS',
  'GSUB',
  'EBSC',
  'JSTF',
  'MATH',
  'CBDT',
  'CBLC',
  'COLR',
  'CPAL',
  'SVG ',
  'sbix',
  'acnt',
  'avar',
  'bdat',
  'bloc',
  'bsln',
  'cvar',
  'fdsc',
  'feat',
  'fmtx',
  'fvar',
  'gvar',
  'hsty',
  'just',
  'lcar',
  'mort',
  'morx',
  'opbd',
  'prop',
  'trak',
  'Zapf',
  'Silf',
  'Glat',
  'Gloc',
  'Feat',
  'Sill',
] as const;

const etiqueta = (vista: DataView, desde: number): string =>
  String.fromCharCode(
    vista.getUint8(desde),
    vista.getUint8(desde + 1),
    vista.getUint8(desde + 2),
    vista.getUint8(desde + 3),
  );

const vistaDe = (bytes: Uint8Array, desde = 0, largo = bytes.byteLength - desde): DataView =>
  new DataView(bytes.buffer, bytes.byteOffset + desde, largo);

export function abrirTipografia(bytes: Uint8Array): Tablas {
  const firma = etiqueta(vistaDe(bytes), 0);
  if (firma === 'wOF2') return abrirWoff2(bytes);
  if (firma === 'wOFF') return abrirWoff(bytes);
  if (firma === 'true' || firma === 'OTTO' || firma === '\u0000\u0001\u0000\u0000') return abrirSfnt(bytes);
  throw new Error(`No es un archivo de letra conocido (empieza por «${firma}»)`);
}

function abrirSfnt(bytes: Uint8Array): Tablas {
  const vista = vistaDe(bytes);
  const cuantas = vista.getUint16(4);
  const tablas = new Map<string, DataView>();
  for (let i = 0; i < cuantas; i += 1) {
    const entrada = 12 + 16 * i;
    tablas.set(
      etiqueta(vista, entrada),
      vistaDe(bytes, vista.getUint32(entrada + 8), vista.getUint32(entrada + 12)),
    );
  }
  return tablas;
}

function abrirWoff(bytes: Uint8Array): Tablas {
  const vista = vistaDe(bytes);
  const cuantas = vista.getUint16(12);
  const tablas = new Map<string, DataView>();
  for (let i = 0; i < cuantas; i += 1) {
    const entrada = 44 + 20 * i;
    const desde = vista.getUint32(entrada + 4);
    const comprimida = vista.getUint32(entrada + 8);
    const original = vista.getUint32(entrada + 12);
    const datos = bytes.subarray(desde, desde + comprimida);
    const tabla = comprimida < original ? new Uint8Array(inflateSync(datos)) : datos;
    tablas.set(etiqueta(vista, entrada), vistaDe(tabla));
  }
  return tablas;
}

/** Entero de longitud variable de WOFF2: siete bits por byte, el bit alto dice si sigue. */
function leerBase128(vista: DataView, desde: number): { readonly valor: number; readonly siguiente: number } {
  let valor = 0;
  for (let i = 0; i < 5; i += 1) {
    const byte = vista.getUint8(desde + i);
    if (i === 0 && byte === 0x80) throw new Error('WOFF2 mal formado: entero con ceros a la izquierda');
    valor = valor * 128 + (byte & 0x7f);
    if ((byte & 0x80) === 0) return { valor, siguiente: desde + i + 1 };
  }
  throw new Error('WOFF2 mal formado: entero de más de cinco bytes');
}

function abrirWoff2(bytes: Uint8Array): Tablas {
  const vista = vistaDe(bytes);
  const cuantas = vista.getUint16(12);
  const comprimido = vista.getUint32(20);
  const directorio: { readonly nombre: string; readonly largo: number }[] = [];
  let cursor = 48;
  for (let i = 0; i < cuantas; i += 1) {
    const marcas = vista.getUint8(cursor);
    cursor += 1;
    const indice = marcas & 0x3f;
    let nombre: string = ETIQUETAS_WOFF2[indice] ?? '';
    if (indice === 63) {
      nombre = etiqueta(vista, cursor);
      cursor += 4;
    }
    const original = leerBase128(vista, cursor);
    cursor = original.siguiente;
    const version = marcas >> 6;
    // En `glyf` y `loca` la versión 0 es la transformada; en las demás, la 0 es la que no se toca.
    const transformada = nombre === 'glyf' || nombre === 'loca' ? version !== 3 : version !== 0;
    let largo = original.valor;
    if (transformada) {
      const leido = leerBase128(vista, cursor);
      cursor = leido.siguiente;
      largo = leido.valor;
    }
    directorio.push({ nombre, largo });
  }
  const datos = new Uint8Array(brotliDecompressSync(bytes.subarray(cursor, cursor + comprimido)));
  const tablas = new Map<string, DataView>();
  let desde = 0;
  for (const { nombre, largo } of directorio) {
    tablas.set(nombre, vistaDe(datos, desde, largo));
    desde += largo;
  }
  if (desde !== datos.byteLength) {
    throw new Error(`WOFF2 mal formado: las tablas suman ${desde} bytes y hay ${datos.byteLength}`);
  }
  return tablas;
}
