import { crc32, deflateSync } from 'node:zlib';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { codificarPng, decodificarPng } from './png.ts';

/** Un PNG escrito a mano, trozo a trozo, para no depender del codificador que se prueba. */
function pngAMano(
  ancho: number,
  alto: number,
  tipoDeColor: number,
  filas: readonly number[],
  opciones: { profundidad?: number; entrelazado?: number; trozosIdat?: number; crcRoto?: boolean } = {},
): Buffer {
  const trozo = (tipo: string, datos: Buffer, roto = false): Buffer => {
    const cabecera = Buffer.alloc(8);
    cabecera.writeUInt32BE(datos.length, 0);
    cabecera.write(tipo, 4, 'latin1');
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE((crc32(Buffer.concat([cabecera.subarray(4), datos])) + (roto ? 1 : 0)) >>> 0, 0);
    return Buffer.concat([cabecera, datos, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(ancho, 0);
  ihdr.writeUInt32BE(alto, 4);
  ihdr[8] = opciones.profundidad ?? 8;
  ihdr[9] = tipoDeColor;
  ihdr[12] = opciones.entrelazado ?? 0;
  const comprimido = deflateSync(Buffer.from(filas));
  const partes = opciones.trozosIdat ?? 1;
  const corte = Math.ceil(comprimido.length / partes);
  const idats = Array.from({ length: partes }, (_, i) =>
    trozo('IDAT', comprimido.subarray(i * corte, (i + 1) * corte), opciones.crcRoto === true && i === 0),
  );
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    trozo('IHDR', ihdr),
    ...idats,
    trozo('IEND', Buffer.alloc(0)),
  ]);
}

const pixeles = (datos: Uint8Array): number[][] => {
  const lista: number[][] = [];
  for (let i = 0; i < datos.length; i += 4) lista.push([...datos.subarray(i, i + 4)]);
  return lista;
};

// La imagen de referencia, de 2 × 2: (10,20,30) (40,60,80) / (15,25,35) (50,70,90).
const REFERENCIA = [
  [10, 20, 30, 255],
  [40, 60, 80, 255],
  [15, 25, 35, 255],
  [50, 70, 90, 255],
];

describe('decodificar PNG', () => {
  it('deshace los filtros Sub y Paeth, calculados a mano', () => {
    // Fila 0 con Sub: cada byte menos el del píxel de la izquierda.
    // Fila 1 con Paeth: los seis predictores eligen el byte de arriba (comprobado a mano).
    const png = pngAMano(2, 2, 2, [1, 10, 20, 30, 30, 40, 50, 4, 5, 5, 5, 10, 10, 10]);
    const imagen = decodificarPng(png);
    expect([imagen.ancho, imagen.alto]).toEqual([2, 2]);
    expect(pixeles(imagen.datos)).toEqual(REFERENCIA);
  });

  it('deshace los filtros Up y Average', () => {
    expect(
      pixeles(decodificarPng(pngAMano(2, 2, 2, [0, 10, 20, 30, 40, 60, 80, 2, 5, 5, 5, 10, 10, 10])).datos),
    ).toEqual(REFERENCIA);
    // Average: el predictor es la media entera de izquierda y arriba (27, 42 y 57 en el segundo píxel).
    expect(
      pixeles(
        decodificarPng(pngAMano(2, 2, 2, [0, 10, 20, 30, 40, 60, 80, 3, 10, 15, 20, 23, 28, 33])).datos,
      ),
    ).toEqual(REFERENCIA);
  });

  it('la suma da la vuelta al pasar de 255', () => {
    // 250 y luego 11 con Sub: (250 + 11) mod 256 = 5.
    const imagen = decodificarPng(pngAMano(2, 1, 2, [1, 250, 0, 0, 11, 0, 0]));
    expect(pixeles(imagen.datos)).toEqual([
      [250, 0, 0, 255],
      [5, 0, 0, 255],
    ]);
  });

  it('conserva la transparencia y admite los datos repartidos en varios trozos', () => {
    const png = pngAMano(2, 1, 6, [0, 1, 2, 3, 4, 5, 6, 7, 8], { trozosIdat: 3 });
    expect(pixeles(decodificarPng(png).datos)).toEqual([
      [1, 2, 3, 4],
      [5, 6, 7, 8],
    ]);
  });

  it('rechaza lo que no sabe leer, diciendo qué es', () => {
    expect(() => decodificarPng(Buffer.from('no soy un png'))).toThrow(/firma/u);
    expect(() => decodificarPng(pngAMano(1, 1, 2, [0, 1, 2, 3], { crcRoto: true }))).toThrow(/CRC/u);
    expect(() => decodificarPng(pngAMano(1, 1, 3, [0, 0]))).toThrow(/tipo de color 3/u);
    expect(() => decodificarPng(pngAMano(1, 1, 2, [0, 0, 0, 0, 0, 0, 0], { profundidad: 16 }))).toThrow(
      /16 bits/u,
    );
    expect(() => decodificarPng(pngAMano(1, 1, 2, [0, 1, 2, 3], { entrelazado: 1 }))).toThrow(/entrelaz/u);
    expect(() => decodificarPng(pngAMano(1, 1, 2, [7, 1, 2, 3]))).toThrow(/filtro 7/u);
  });
});

describe('codificar PNG', () => {
  test.prop([
    fc
      .record({ ancho: fc.integer({ min: 1, max: 9 }), alto: fc.integer({ min: 1, max: 9 }) })
      .chain(({ ancho, alto }) =>
        fc.record({
          ancho: fc.constant(ancho),
          alto: fc.constant(alto),
          datos: fc.uint8Array({ minLength: ancho * alto * 4, maxLength: ancho * alto * 4 }),
        }),
      ),
  ])('lo que se codifica se decodifica igual', (imagen) => {
    const vuelta = decodificarPng(codificarPng(imagen));
    expect(vuelta.ancho).toBe(imagen.ancho);
    expect(vuelta.alto).toBe(imagen.alto);
    expect([...vuelta.datos]).toEqual([...imagen.datos]);
  });
});
