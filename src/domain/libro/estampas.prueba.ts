import { describe, expect, it } from 'vitest';
import type { Pose, Solido } from '../montaje/montaje.ts';
import { medidaDelNombre, nombresDeLaEstampa, PAPELES } from './estampas.ts';
import type { Guion } from './recorrido.ts';

describe('lo que mide un nombre', () => {
  it('media letra por cada una, y aire a los lados', () => {
    expect(medidaDelNombre('Chip', 20)).toEqual({ ancho: 56, alto: 30 });
    expect(medidaDelNombre('Módulo', 10)).toEqual({ ancho: 38, alto: 15 });
  });
});

describe('los nombres de una estampa', () => {
  const reposo: Pose = { mira: [0, 0, 0], distancia: 90, grados: 0, altura: 60 };
  const caja = { forma: 'caja', material: 'laca' } as const;
  const solidos: readonly Solido[] = [
    { ...caja, id: 'placa', pieza: 'placa', en: [0, -1, 0], mide: [40, 1, 12] },
    { ...caja, id: 'chip', pieza: 'chip', en: [-10, 0, 0], mide: [6, 1, 6] },
    { ...caja, id: 'ficha', pieza: 'ficha', en: [8, 0, 0], mide: [2, 1, 2] },
    { ...caja, id: 'pasta', pieza: 'pasta', en: [14, 0, 0], mide: [2, 1, 2] },
    { ...caja, id: 'tornillo', pieza: 'tornillo', en: [-18, 0, 4], mide: [1, 1, 1] },
  ];
  const guion: Guion = {
    paradas: [
      { pieza: 'placa', nivel: 0, enLaEstampa: 'siempre' },
      { pieza: 'chip', nivel: 0, enLaEstampa: 'siempre' },
      { pieza: 'ficha', nivel: 0, enLaEstampa: 'a-lo-ancho' },
      { pieza: 'pasta', nivel: 0 },
      { pieza: 'tornillo', nivel: 0, enLaEstampa: 'en-estrecho' },
    ],
    montajeEn: () => ({ metros: 1, solidos, pose: reposo }),
    reposo: { ancho: reposo, estrecho: { ...reposo, distancia: 140 } },
    casos: {},
  };
  const nombres = { placa: 'Módulo', chip: 'Chip', ficha: 'Ficha del módulo', tornillo: 'Tornillo' };
  const nombreDe = (pieza: string): string => new Map(Object.entries(nombres)).get(pieza) ?? 'sin nombre';

  it('van los que dice el guion, y los que solo caben en una de las dos van solo en ella', () => {
    const enCada = (['ancho', 'estrecho'] as const).map((tamano) =>
      nombresDeLaEstampa(guion, tamano, nombreDe)
        .map(({ pieza }) => pieza)
        .toSorted(),
    );
    expect(enCada).toEqual([
      ['chip', 'ficha', 'placa'],
      ['chip', 'placa', 'tornillo'],
    ]);
  });

  it('si una pieza está escrita, la línea de su nombre no pasa por encima de la letra', () => {
    const escrito = solidos.map((una): Solido =>
      una.id === 'chip' ? { ...una, impresos: [{ texto: '7935', en: [0, 0], cuerpo: 2 }] } : una,
    );
    const conLetra: Guion = { ...guion, montajeEn: () => ({ metros: 1, solidos: escrito, pose: reposo }) };
    for (const tamano of ['ancho', 'estrecho'] as const) {
      const [antes, ahora] = [guion, conLetra].map((uno) =>
        nombresDeLaEstampa(uno, tamano, nombreDe).find(({ pieza }) => pieza === 'chip'),
      );
      expect(ahora).toMatchObject({ pisa: 0, tapa: 0, tacha: 0 });
      expect(ahora?.desde).not.toEqual(antes?.desde);
    }
  });

  it('cada uno mide lo que su nombre escrito, y ninguno pisa ni tapa nada', () => {
    for (const tamano of ['ancho', 'estrecho'] as const) {
      const { letra, ancho, alto } = PAPELES[tamano];
      for (const { pieza, caja: hueco, pisa, tapa } of nombresDeLaEstampa(guion, tamano, nombreDe)) {
        const mide = medidaDelNombre(nombreDe(pieza), letra);
        expect(hueco[2] - hueco[0]).toBeCloseTo(mide.ancho, 6);
        expect(hueco[3] - hueco[1]).toBeCloseTo(mide.alto, 6);
        expect([pisa, tapa]).toEqual([0, 0]);
        expect(hueco[0] >= 0 && hueco[1] >= 0 && hueco[2] <= ancho && hueco[3] <= alto).toBe(true);
      }
    }
  });
});
