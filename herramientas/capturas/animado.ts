/**
 * Junta imágenes WebP sueltas en una que se mueve.
 *
 * El navegador sabe guardar un WebP quieto, pero no uno animado. El formato es sencillo: una cabecera, cuántas vueltas
 * da y un trozo por fotograma, con su sitio, su tamaño, lo que dura y la imagen tal cual. Cada fotograma trae solo lo
 * que ha cambiado y se pone encima de lo que había.
 * https://developers.google.com/speed/webp/docs/riff_container
 */
export interface Fotograma {
  /** Dónde va, en píxeles. El formato solo guarda números pares. */
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  /** Cuánto se queda puesto, en milisegundos. */
  readonly dura: number;
  /** La imagen, como la guarda el navegador. */
  readonly bytes: Uint8Array;
}

const CABECERA = 12;
/** Los trozos que llevan imagen: con pérdida, sin ella y la transparencia. */
const DE_IMAGEN: ReadonlySet<string> = new Set(['VP8 ', 'VP8L', 'ALPH']);

const letras = (texto: string): number[] => Array.from(texto, (letra) => letra.charCodeAt(0));
const enBytes = (numero: number, cuantos: number): number[] =>
  Array.from({ length: cuantos }, (_, i) => Math.floor(numero / 256 ** i) % 256);

function trozo(clase: string, datos: Uint8Array): Uint8Array {
  const entero = new Uint8Array(8 + datos.length + (datos.length % 2));
  entero.set([...letras(clase), ...enBytes(datos.length, 4)]);
  entero.set(datos, 8);
  return entero;
}

function unir(partes: readonly Uint8Array[]): Uint8Array {
  const entero = new Uint8Array(partes.reduce((suma, { length }) => suma + length, 0));
  let sitio = 0;
  for (const parte of partes) {
    entero.set(parte, sitio);
    sitio += parte.length;
  }
  return entero;
}

/** Los trozos con imagen de un WebP quieto, tal cual. Un perfil de color u otra nota no valen dentro de un fotograma. */
function imagenDe(bytes: Uint8Array): Uint8Array {
  const texto = (desde: number): string => String.fromCharCode(...bytes.subarray(desde, desde + 4));
  if (texto(0) !== 'RIFF' || texto(8) !== 'WEBP') throw new Error('Un fotograma no es un WebP');
  const vista = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const partes: Uint8Array[] = [];
  let sitio = CABECERA;
  while (sitio < bytes.length) {
    const largo = vista.getUint32(sitio + 4, true);
    const fin = sitio + 8 + largo + (largo % 2);
    if (DE_IMAGEN.has(texto(sitio))) partes.push(bytes.subarray(sitio, fin));
    sitio = fin;
  }
  return unir(partes);
}

export function animar(
  fotogramas: readonly Fotograma[],
  { ancho, alto }: { readonly ancho: number; readonly alto: number },
): Uint8Array {
  if (fotogramas.length === 0) throw new Error('No hay ningún fotograma que juntar');
  const cuadros = fotogramas.map((uno, i) => {
    const cual = `El fotograma ${String(i + 1)}`;
    if (uno.x % 2 !== 0 || uno.y % 2 !== 0) throw new Error(`${cual} empieza en un número impar`);
    if (uno.x + uno.ancho > ancho || uno.y + uno.alto > alto) throw new Error(`${cual} se sale de la imagen`);
    const sitio = [
      ...enBytes(uno.x / 2, 3),
      ...enBytes(uno.y / 2, 3),
      ...enBytes(uno.ancho - 1, 3),
      ...enBytes(uno.alto - 1, 3),
      ...enBytes(uno.dura, 3),
      // Se pone encima de lo que hay, sin mezclar y sin borrar nada después.
      0b10,
    ];
    return trozo('ANMF', unir([Uint8Array.from(sitio), imagenDe(uno.bytes)]));
  });
  const ANIMADO = 0b10;
  const cuerpo = unir([
    Uint8Array.from(letras('WEBP')),
    trozo('VP8X', Uint8Array.from([ANIMADO, 0, 0, 0, ...enBytes(ancho - 1, 3), ...enBytes(alto - 1, 3)])),
    // Sin color de fondo y dando vueltas para siempre.
    trozo('ANIM', new Uint8Array(6)),
    ...cuadros,
  ]);
  return trozo('RIFF', cuerpo);
}
