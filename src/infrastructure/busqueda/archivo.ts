/**
 * Una parte del índice de nombres dentro de un solo archivo: la huella del índice al que pertenece, cuánto
 * ocupa su texto, el texto y los números.
 *
 * Las partes se apoyan unas en otras. Si el sitio se publica de nuevo entre dos descargas, llegarían partes
 * de dos índices distintos y saldrían nombres cambiados. La huella es la misma en todas las de un índice.
 */
import type { ParteDelIndice } from '#aplicacion/busqueda/formato.ts';

export const LARGO_DE_LA_HUELLA = 16;
const CABECERA = LARGO_DE_LA_HUELLA + Uint32Array.BYTES_PER_ELEMENT;

export interface ArchivoAbierto {
  readonly huella: string;
  readonly parte: ParteDelIndice;
}

export function juntarArchivo(huella: string, { texto, numeros }: ParteDelIndice): Uint8Array<ArrayBuffer> {
  const codificador = new TextEncoder();
  const suya = codificador.encode(huella);
  if (suya.length !== LARGO_DE_LA_HUELLA)
    throw new RangeError(`La huella ocupa ${suya.length} bytes y tiene que ocupar ${LARGO_DE_LA_HUELLA}`);
  const enBytes = codificador.encode(texto);
  const archivo = new Uint8Array(CABECERA + enBytes.length + numeros.length);
  archivo.set(suya);
  new DataView(archivo.buffer).setUint32(LARGO_DE_LA_HUELLA, enBytes.length);
  archivo.set(enBytes, CABECERA);
  archivo.set(numeros, CABECERA + enBytes.length);
  return archivo;
}

export function abrirArchivo(archivo: Uint8Array): ArchivoAbierto {
  const cortado = (): Error => new Error('El archivo del índice de nombres está cortado');
  if (archivo.length < CABECERA) throw cortado();
  const vista = new DataView(archivo.buffer, archivo.byteOffset, archivo.length);
  const finDelTexto = CABECERA + vista.getUint32(LARGO_DE_LA_HUELLA);
  if (archivo.length < finDelTexto) throw cortado();
  // Una marca de orden al principio del texto es parte del texto.
  const descodificador = new TextDecoder('utf-8', { ignoreBOM: true });
  return {
    huella: descodificador.decode(archivo.subarray(0, LARGO_DE_LA_HUELLA)),
    parte: {
      texto: descodificador.decode(archivo.subarray(CABECERA, finDelTexto)),
      numeros: archivo.slice(finDelTexto),
    },
  };
}
