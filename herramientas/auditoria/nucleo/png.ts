/**
 * Lectura y escritura de PNG, lo justo para las capturas de Chrome: 8 bits por canal, RGB o RGBA, sin
 * entrelazar. Así la auditoría mira los píxeles sin depender de una biblioteca de imagen.
 *
 * Formato: https://www.w3.org/TR/png-3/ (trozos, filtros por fila y compresión zlib).
 */
import { crc32, deflateSync, inflateSync } from 'node:zlib';

/** Píxeles RGBA, fila a fila, de arriba abajo. */
export interface Imagen {
  readonly ancho: number;
  readonly alto: number;
  readonly datos: Uint8Array;
}

const FIRMA = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BYTES_POR_PIXEL: Readonly<Record<number, number>> = { 2: 3, 6: 4 };

interface Cabecera {
  readonly ancho: number;
  readonly alto: number;
  readonly bytesPorPixel: number;
}

function leerCabecera(datos: Buffer): Cabecera {
  const profundidad = datos[8];
  const tipo = datos[9] ?? -1;
  const bytesPorPixel = BYTES_POR_PIXEL[tipo];
  if (bytesPorPixel === undefined) throw new Error(`PNG con tipo de color ${tipo}: solo se leen RGB y RGBA`);
  if (profundidad !== 8) throw new Error(`PNG de ${profundidad} bits por canal: solo se leen los de 8`);
  if (datos[12] !== 0) throw new Error('PNG entrelazado: solo se leen los que no lo están');
  return { ancho: datos.readUInt32BE(0), alto: datos.readUInt32BE(4), bytesPorPixel };
}

/** El predictor de Paeth elige, de izquierda, arriba y arriba-izquierda, el más cercano a a + b − c. */
function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  return pb <= pc ? b : c;
}

function deshacerFiltros(crudo: Buffer, { ancho, alto, bytesPorPixel }: Cabecera): Uint8Array {
  const porFila = ancho * bytesPorPixel;
  const salida = new Uint8Array(porFila * alto);
  for (let y = 0; y < alto; y += 1) {
    // Un byte que falta (PNG truncado) se trata como un filtro que no existe.
    const filtro = crudo[y * (porFila + 1)] ?? -1;
    const origen = y * (porFila + 1) + 1;
    const fila = y * porFila;
    for (let x = 0; x < porFila; x += 1) {
      const valor = crudo[origen + x] ?? 0;
      const a = x >= bytesPorPixel ? (salida[fila + x - bytesPorPixel] ?? 0) : 0;
      const b = y > 0 ? (salida[fila - porFila + x] ?? 0) : 0;
      const c = x >= bytesPorPixel && y > 0 ? (salida[fila - porFila + x - bytesPorPixel] ?? 0) : 0;
      let prediccion: number;
      switch (filtro) {
        case 0:
          prediccion = 0;
          break;
        case 1:
          prediccion = a;
          break;
        case 2:
          prediccion = b;
          break;
        case 3:
          prediccion = (a + b) >> 1;
          break;
        case 4:
          prediccion = paeth(a, b, c);
          break;
        default:
          throw new Error(`PNG con filtro ${filtro} en la fila ${y}: no existe`);
      }
      salida[fila + x] = (valor + prediccion) & 0xff;
    }
  }
  return salida;
}

function aRgba(pixeles: Uint8Array, { ancho, alto, bytesPorPixel }: Cabecera): Uint8Array {
  if (bytesPorPixel === 4) return pixeles;
  const rgba = new Uint8Array(ancho * alto * 4);
  for (let i = 0, j = 0; i < pixeles.length; i += 3, j += 4) {
    rgba[j] = pixeles[i] ?? 0;
    rgba[j + 1] = pixeles[i + 1] ?? 0;
    rgba[j + 2] = pixeles[i + 2] ?? 0;
    rgba[j + 3] = 255;
  }
  return rgba;
}

export function decodificarPng(png: Buffer): Imagen {
  if (png.length < FIRMA.length || !png.subarray(0, FIRMA.length).equals(FIRMA)) {
    throw new Error('No es un PNG: la firma de los ocho primeros bytes no coincide');
  }
  let cabecera: Cabecera | null = null;
  const comprimidos: Buffer[] = [];
  for (let posicion = FIRMA.length; posicion + 12 <= png.length;) {
    const longitud = png.readUInt32BE(posicion);
    const tipo = png.toString('latin1', posicion + 4, posicion + 8);
    const datos = png.subarray(posicion + 8, posicion + 8 + longitud);
    const crc = png.readUInt32BE(posicion + 8 + longitud);
    if (crc32(png.subarray(posicion + 4, posicion + 8 + longitud)) !== crc) {
      throw new Error(`PNG dañado: el CRC del trozo ${tipo} no coincide`);
    }
    if (tipo === 'IHDR') cabecera = leerCabecera(datos);
    else if (tipo === 'IDAT') comprimidos.push(datos);
    else if (tipo === 'IEND') break;
    posicion += 12 + longitud;
  }
  if (cabecera === null) throw new Error('PNG sin cabecera IHDR');
  const pixeles = deshacerFiltros(inflateSync(Buffer.concat(comprimidos)), cabecera);
  return { ancho: cabecera.ancho, alto: cabecera.alto, datos: aRgba(pixeles, cabecera) };
}

function trozo(tipo: string, datos: Buffer): Buffer {
  const cabecera = Buffer.alloc(8);
  cabecera.writeUInt32BE(datos.length, 0);
  cabecera.write(tipo, 4, 'latin1');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([cabecera.subarray(4), datos])), 0);
  return Buffer.concat([cabecera, datos, crc]);
}

/** PNG RGBA sin filtros: los recortes del informe son pequeños y no merece la pena comprimir mejor. */
export function codificarPng({ ancho, alto, datos }: Imagen): Buffer {
  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
  cabecera[8] = 8;
  cabecera[9] = 6;
  const porFila = ancho * 4;
  const filas = Buffer.alloc((porFila + 1) * alto);
  for (let y = 0; y < alto; y += 1) {
    filas.set(datos.subarray(y * porFila, (y + 1) * porFila), y * (porFila + 1) + 1);
  }
  return Buffer.concat([
    FIRMA,
    trozo('IHDR', cabecera),
    trozo('IDAT', deflateSync(filas)),
    trozo('IEND', Buffer.alloc(0)),
  ]);
}
