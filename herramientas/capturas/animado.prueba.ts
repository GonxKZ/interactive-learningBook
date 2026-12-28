import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { animar, type Fotograma } from './animado.ts';

const letras = (texto: string): number[] => Array.from(texto, (letra) => letra.charCodeAt(0));
const de32 = (numero: number): number[] => [0, 8, 16, 24].map((lugar) => (numero >>> lugar) & 0xff);

/** Una imagen quieta como las que da el navegador: su cabecera, un trozo con la imagen y, si hace falta, un byte de relleno. */
function quieta(imagen: readonly number[], clase = 'VP8 '): Uint8Array {
  const trozo = [
    ...letras(clase),
    ...de32(imagen.length),
    ...imagen,
    ...(imagen.length % 2 === 1 ? [0] : []),
  ];
  return Uint8Array.from([...letras('RIFF'), ...de32(trozo.length + 4), ...letras('WEBP'), ...trozo]);
}

interface Trozo {
  readonly clase: string;
  readonly datos: readonly number[];
}
/** Lee los trozos de un archivo sin usar nada de lo que se prueba. */
function trozosDe(bytes: Uint8Array): Trozo[] {
  const de = (desde: number, cuantos: number): number =>
    Array.from({ length: cuantos }, (_, i) => (bytes[desde + i] ?? 0) * 256 ** i).reduce((a, b) => a + b, 0);
  const texto = (desde: number): string => String.fromCharCode(...bytes.subarray(desde, desde + 4));
  expect(texto(0)).toBe('RIFF');
  expect(de(4, 4)).toBe(bytes.length - 8);
  expect(texto(8)).toBe('WEBP');
  const trozos: Trozo[] = [];
  let sitio = 12;
  while (sitio < bytes.length) {
    const largo = de(sitio + 4, 4);
    trozos.push({ clase: texto(sitio), datos: Array.from(bytes.subarray(sitio + 8, sitio + 8 + largo)) });
    sitio += 8 + largo + (largo % 2);
  }
  expect(sitio).toBe(bytes.length);
  return trozos;
}
const de24 = (datos: readonly number[], desde: number): number =>
  (datos[desde] ?? 0) + (datos[desde + 1] ?? 0) * 256 + (datos[desde + 2] ?? 0) * 65_536;

const fotogramas = fc.array(
  fc.record({
    imagen: fc.array(fc.integer({ min: 0, max: 255 }), { minLength: 1, maxLength: 40 }),
    x: fc.nat(300).map((mitad) => mitad * 2),
    y: fc.nat(300).map((mitad) => mitad * 2),
    ancho: fc.integer({ min: 1, max: 400 }),
    alto: fc.integer({ min: 1, max: 400 }),
    dura: fc.integer({ min: 0, max: 5000 }),
  }),
  { minLength: 1, maxLength: 12 },
);

describe('un WebP animado', () => {
  test('guarda cada fotograma en su orden, con su sitio, su tamaño y lo que dura', () => {
    fc.assert(
      fc.property(fotogramas, (lista) => {
        const entrada: Fotograma[] = lista.map(({ imagen, ...sitio }) => ({
          ...sitio,
          bytes: quieta(imagen),
        }));
        const [cabecera, vueltas, ...cuadros] = trozosDe(animar(entrada, { ancho: 1000, alto: 1000 }));
        expect(cabecera?.clase).toBe('VP8X');
        expect(de24(cabecera?.datos ?? [], 4) + 1).toBe(1000);
        expect(de24(cabecera?.datos ?? [], 7) + 1).toBe(1000);
        expect(vueltas).toEqual({ clase: 'ANIM', datos: [0, 0, 0, 0, 0, 0] });
        expect(cuadros.map(({ clase }) => clase)).toEqual(lista.map(() => 'ANMF'));
        cuadros.forEach(({ datos }, i) => {
          const pedido = lista[i];
          expect({
            x: de24(datos, 0) * 2,
            y: de24(datos, 3) * 2,
            ancho: de24(datos, 6) + 1,
            alto: de24(datos, 9) + 1,
            dura: de24(datos, 12),
          }).toEqual({
            x: pedido?.x,
            y: pedido?.y,
            ancho: pedido?.ancho,
            alto: pedido?.alto,
            dura: pedido?.dura,
          });
          // Detrás de sus dieciséis bytes va la imagen, tal cual venía.
          expect(datos.slice(16)).toEqual(Array.from(quieta(pedido?.imagen ?? []).subarray(12)));
        });
      }),
    );
  });

  test('de cada imagen coge solo lo que se ve: ni perfiles de color ni otras notas', () => {
    const suelta = quieta([7, 8]);
    const nota = [...letras('EXIF'), ...de32(3), 1, 2, 3, 0];
    const conNota = Uint8Array.from([
      ...letras('RIFF'),
      ...de32(suelta.length - 8 + nota.length),
      ...letras('WEBP'),
      ...nota,
      ...suelta.subarray(12),
    ]);
    const sitio = { x: 0, y: 0, ancho: 2, alto: 2, dura: 40 };
    const medidas = { ancho: 2, alto: 2 };
    expect(animar([{ ...sitio, bytes: conNota }], medidas)).toEqual(
      animar([{ ...sitio, bytes: suelta }], medidas),
    );
  });

  test('no admite lo que el formato no sabe guardar', () => {
    const uno = { x: 0, y: 0, ancho: 4, alto: 4, dura: 40, bytes: quieta([1]) };
    const medidas = { ancho: 8, alto: 8 };
    expect(() => animar([{ ...uno, x: 3 }], medidas)).toThrow('empieza en un número impar');
    expect(() => animar([{ ...uno, x: 6 }], medidas)).toThrow('se sale');
    expect(() => animar([{ ...uno, bytes: Uint8Array.from(letras('PNG')) }], medidas)).toThrow(
      'no es un WebP',
    );
    expect(() => animar([], medidas)).toThrow('ningún fotograma');
  });
});
