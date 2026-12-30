import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { EntornoDeMedicion, Medicion } from '#dominio/evidencia/evidencia.ts';
import { abrirEvidencia } from '#infra/evidencia/evidencia.ts';
import { ejeHorizontal, ejeVertical, rotulosQueCaben } from './escala.ts';
import { decirCondiciones, prepararMedicion } from './preparar.ts';
import { alturaDe, medidasEn } from './trazo.ts';

const entorno: EntornoDeMedicion = {
  procesador: 'Zen 4',
  sistema: 'Linux 7.0',
  compilador: 'gcc 15.2',
  opciones: '-O2',
  aislamiento: 'un solo hilo fijado a un núcleo',
  cargaInicial: 74.76,
  fecha: '2026-12-21',
};
const medicion = (series: Medicion['series']): Medicion => ({
  id: 'prueba/mide',
  huella: 'h',
  pregunta: '¿Cuánto?',
  magnitud: 'Tiempo',
  unidad: 'ms',
  variable: 'Datos',
  entorno,
  series,
  amenazas: ['Ninguna.'],
});

describe('el eje de abajo', () => {
  it('si cada valor es el doble que el anterior, van a la misma distancia', () => {
    const { sitio, doblando, hueco } = ejeHorizontal([1, 2, 4, 8]);
    expect(doblando).toBe(true);
    expect([...sitio.values()]).toEqual([0.125, 0.375, 0.625, 0.875]);
    expect(hueco).toBe(0.25);
  });

  it('si no, la distancia es la de verdad', () => {
    const { sitio, doblando } = ejeHorizontal([1, 2, 5]);
    expect(doblando).toBe(false);
    expect([...sitio.values()]).toEqual([0.1, 0.3, 0.9]);
  });

  it('dos valores no bastan para decir que se dobla', () => {
    expect(ejeHorizontal([1, 2]).doblando).toBe(false);
  });

  it('los que no son números van en el orden en que se dan', () => {
    expect([...ejeHorizontal(['gcc', 'clang']).sitio]).toEqual([
      ['gcc', 0.25],
      ['clang', 0.75],
    ]);
  });

  it('un rótulo que pisaría al anterior no se escribe, y el primero siempre está', () => {
    const rotulos = Array.from({ length: 10 }, (_, i) => ({ sitio: (i + 0.5) / 10, texto: '1024' }));
    expect([...rotulosQueCaben(rotulos, 0.03)]).toEqual([0, 2, 4, 6, 8]);
    expect(rotulosQueCaben(rotulos, 0.01).size).toBe(10);
  });
});

describe('el eje de la izquierda', () => {
  test.prop([fc.double({ min: 1e-6, max: 1e9, noNaN: true })])(
    'empieza en cero, sube en saltos iguales y pasa de lo mayor sin que sobre un salto',
    (mayor) => {
      const marcas = ejeVertical(mayor);
      const [cero, salto = 0] = marcas;
      expect(cero).toBe(0);
      const tope = marcas.at(-1) ?? 0;
      expect(tope).toBeGreaterThanOrEqual(mayor * (1 - 1e-8));
      expect(tope - salto).toBeLessThan(mayor);
      expect(marcas.length).toBeLessThanOrEqual(5);
      for (const [i, marca] of marcas.entries()) expect(marca).toBeCloseTo(i * salto, 6);
    },
  );
});

describe('el trazo', () => {
  it('una columna cerrada tiene todas sus medidas en el mismo sitio, y abierta van en orden', () => {
    const punto = { x: 500, medidas: [900, 800, 700] };
    expect(medidasEn(punto, 0, 10)).toBe('M500 900h0M500 800h0M500 700h0');
    expect(medidasEn(punto, 1, 10)).toBe('M490 900h0M500 800h0M510 700h0');
  });

  it('el cero está abajo y el tope arriba', () => {
    expect([alturaDe(0, 40), alturaDe(40, 40), alturaDe(10, 40)]).toEqual([1000, 0, 750]);
  });
});

describe('lo que se dice', () => {
  it('de una columna: la mediana, lo que hay y entre qué está la de verdad', () => {
    const { columnas } = prepararMedicion(
      medicion([
        { nombre: 'una', puntos: [{ x: 16, repeticiones: [13, 12, 14, 11, 15, 16, 10, 17, 9, 18, 8] }] },
      ]),
    );
    expect(columnas[0]?.frase).toBe(
      'Con 16, la mediana es 13 ms; las 11 medidas van de 8 a 18 ms. La mediana de verdad está entre 9 y 17 ms, con un 98,8 % de confianza.',
    );
  });

  it('con una sola medida no se da por mediana de nada', () => {
    const { columnas } = prepararMedicion(
      medicion([{ nombre: 'una', puntos: [{ x: 1, repeticiones: [3.5] }] }]),
    );
    expect(columnas[0]?.frase).toBe('Con 1, la mediana es 3,5 ms, medido una sola vez.');
  });

  it('con dos series, cada una con su nombre y una al lado de la otra', () => {
    const { columnas } = prepararMedicion(
      medicion([
        { nombre: 'cada 4096', puntos: [{ x: 1, repeticiones: [2, 3, 4] }] },
        { nombre: 'cada 4160', puntos: [{ x: 1, repeticiones: [1, 1, 1] }] },
      ]),
    );
    expect(columnas[0]?.frase).toBe(
      'Con 1, las medianas son: cada 4096, 3 ms; las 3 medidas van de 2 a 4 ms. Y cada 4160, 1 ms; las 3 medidas van de 1 a 1 ms.',
    );
    const [una, otra] = columnas[0]?.puntos ?? [];
    expect(una?.x).toBeLessThan(otra?.x ?? 0);
  });

  it('dónde se midió, y que la frecuencia no se anotó', () => {
    expect(decirCondiciones(entorno)).toBe(
      'Medido el 21 de diciembre de 2026 en un Zen 4. No se anotó a qué frecuencia iba. Linux 7.0. Compilado con gcc 15.2, -O2. Un solo hilo fijado a un núcleo. Al empezar, 75 programas querían un núcleo a la vez.',
    );
    expect(decirCondiciones({ ...entorno, megahercios: 5137 })).toContain('Llegó como mucho a 5137 MHz.');
  });

  it('un valor negativo o demasiadas series se dicen en lugar de dibujarse mal', () => {
    expect(() =>
      prepararMedicion(medicion([{ nombre: 'una', puntos: [{ x: 1, repeticiones: [-1] }] }])),
    ).toThrow('el eje empieza en cero');
    const una = { nombre: 'una', puntos: [{ x: 1, repeticiones: [1] }] } as const;
    expect(() =>
      prepararMedicion(
        medicion([
          { ...una, puntos: [{ x: 1, repeticiones: [1] }] },
          ...[1, 2, 3].map((i) => ({
            nombre: String(i),
            puntos: medicion([{ nombre: 'x', puntos: [{ x: 1, repeticiones: [1] }] }]).series[0].puntos,
          })),
        ]),
      ),
    ).toThrow('repártela en dos');
  });
});

describe('las mediciones del libro', () => {
  const evidencia = abrirEvidencia();

  it.each(['cache/de-16-en-16', 'cache/cuantos-vecinos'] as const)(
    '%s se dibuja con todo lo medido',
    async (id) => {
      const guardada = await evidencia.medicion(id);
      const { columnas, repeticiones, marcas } = prepararMedicion(guardada);
      const suyas = guardada.series.flatMap(({ puntos }) => puntos.flatMap((punto) => punto.repeticiones));
      expect(repeticiones).toBe(suyas.length);
      expect(
        columnas.flatMap(({ puntos }) => puntos.flatMap((punto) => punto.repeticiones)).toSorted(),
      ).toEqual(suyas.toSorted());
      expect(marcas[0]).toBe(0);
      expect(marcas.at(-1)).toBeGreaterThanOrEqual(Math.max(...suyas));
      // Dentro del papel, y sin que una columna pise a la siguiente.
      const sitios = columnas.map(({ sitio }) => sitio);
      expect(Math.min(...sitios)).toBeGreaterThan(0);
      expect(Math.max(...sitios)).toBeLessThan(1);
      expect(sitios).toEqual(sitios.toSorted((uno, otro) => uno - otro));
    },
  );
});
