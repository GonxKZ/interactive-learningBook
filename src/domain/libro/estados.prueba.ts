import { describe, expect, it } from 'vitest';
import type { Montaje } from '../montaje/montaje.ts';
import { leerMontaje } from './estados.ts';
import type { Exportado, MontajeLeido } from '../montaje/contrato.ts';

/** Un montaje que solo dice con qué estado se ha hecho. */
const de = (estado: unknown): Montaje => ({
  metros: 1,
  pose: { mira: [0, 0, 0], distancia: 1, grados: 0, altura: 0 },
  solidos: [
    {
      id: JSON.stringify(estado),
      forma: 'caja',
      en: [0, 0, 0],
      mide: [1, 1, 1],
      material: 'papel',
    },
  ],
});
const caminos = (...pasos: readonly (readonly [id: string, cuantos: number])[]) =>
  pasos.map(([id, length]) => ({ id, pasos: { length } }));
const leer = (modulo: Exportado, ...pasos: readonly (readonly [string, number])[]): MontajeLeido => {
  const dibujo = leerMontaje(modulo, caminos(...pasos));
  if (dibujo === null) throw new Error('No dibuja nada');
  return dibujo;
};
const estadoDe = (montaje: Montaje): unknown => JSON.parse(montaje.solidos[0]?.id ?? 'null');

describe('leerMontaje', () => {
  it('un módulo que no dibuja nada no se puede levantar', () => {
    expect(leerMontaje({ INICIAL: { a: 1 }, contar: () => 3 }, [])).toBeNull();
  });

  it('el estado puede ser el propio paso', () => {
    const dibujo = leer(
      { montaje: de, INICIAL: { recorrido: 'ida', paso: null } },
      ['ida', 2],
      ['vuelta', 1],
    );
    expect(estadoDe(dibujo.enReposo)).toEqual({ recorrido: 'ida', paso: null });
    expect(estadoDe(dibujo.enElPaso('ida', 1))).toEqual({ recorrido: 'ida', paso: 1 });
    expect(estadoDe(dibujo.enElPaso('vuelta', 0))).toEqual({ recorrido: 'vuelta', paso: 0 });
  });

  it('si cumple el contrato se lee por él, y no se busca nada más', () => {
    const estadoDelPaso = (recorrido: string, paso: number) => ({ dice: `${recorrido} ${String(paso)}` });
    const PASOS = { ida: [{ dice: 'otra cosa' }, { dice: 'otra cosa' }] };
    const dibujo = leer({ montaje: de, REPOSO: { dice: '' }, estadoDelPaso, PASOS }, ['ida', 2]);
    expect(estadoDe(dibujo.enReposo)).toEqual({ dice: '' });
    expect(estadoDe(dibujo.enElPaso('ida', 1))).toEqual({ dice: 'ida 1' });
    expect(dibujo.enElPaso('ida', 1)).toBe(dibujo.enElPaso('ida', 1));
    // A medias no vale: se dice lo que falta en vez de adivinarlo.
    expect(() => leer({ montaje: de, REPOSO: { dice: '' } }, ['ida', 2])).toThrow('estadoDelPaso');
    expect(() => leer({ montaje: de, estadoDelPaso }, ['ida', 2])).toThrow('REPOSO');
  });

  it('puede estar en una tabla, y sin reposo escrito vale el principio del primer recorrido', () => {
    const PASOS = { ida: [{ q: 1 }, { q: 2 }], vuelta: [{ q: 3 }] };
    const dibujo = leer({ montaje: de, PASOS }, ['ida', 2], ['vuelta', 1]);
    expect(estadoDe(dibujo.enReposo)).toEqual({ q: 1 });
    expect(estadoDe(dibujo.enElPaso('ida', 1))).toEqual({ q: 2 });
    expect(estadoDe(dibujo.enElPaso('vuelta', 0))).toEqual({ q: 3 });
  });

  it('en un mapa, la tabla lleva direcciones', () => {
    const dibujo = leer({ montaje: de, RECORRIDOS: { ida: [null, 32] } }, ['ida', 2]);
    expect(estadoDe(dibujo.enElPaso('ida', 0))).toEqual({ direccion: null });
    expect(estadoDe(dibujo.enElPaso('ida', 1))).toEqual({ direccion: 32 });
  });

  it('una lista es del recorrido que se llama como ella', () => {
    const [IDA_Y_VUELTA, OTRA] = [
      [{ q: 1 }, { q: 2 }],
      [{ q: 8 }, { q: 9 }],
    ];
    const dibujo = leer({ montaje: de, EN_REPOSO: { q: 0 }, IDA_Y_VUELTA, OTRA }, ['ida-y-vuelta', 2]);
    expect(estadoDe(dibujo.enElPaso('ida-y-vuelta', 1))).toEqual({ q: 2 });
  });

  it('la única lista que queda es del único recorrido que queda, si mide lo mismo', () => {
    const modulo = { montaje: de, EN_REPOSO: { q: 0 }, IDA: [{ q: 1 }], A_SALTOS: [{ q: 5 }, { q: 6 }] };
    expect(estadoDe(leer(modulo, ['ida', 1], ['vuelta', 2]).enElPaso('vuelta', 1))).toEqual({ q: 6 });
    const otroLargo = leer(modulo, ['ida', 1], ['vuelta', 3]);
    expect(otroLargo.enElPaso('vuelta', 1)).toBe(otroLargo.enReposo);
  });

  it('con más de un recorrido o más de una lista por juntar no adivina', () => {
    const modulo = { montaje: de, EN_REPOSO: { q: 0 }, ENCENDER: [{ q: 5 }, { q: 6 }] };
    const dibujo = leer(modulo, ['encender-la-luz', 3], ['mirar-la-pata', 2]);
    expect(dibujo.enElPaso('mirar-la-pata', 1)).toBe(dibujo.enReposo);
    const dos = { ...modulo, APAGAR: [{ q: 7 }, { q: 8 }] };
    const conDos = leer(dos, ['mirar-la-pata', 2]);
    expect(conDos.enElPaso('mirar-la-pata', 1)).toBe(conDos.enReposo);
  });

  it('una lista que no es de estados no cuenta', () => {
    const modulo = { montaje: de, EN_REPOSO: { q: 0 }, NOMBRES: ['a', 'b'], MEDIDAS: [{ w: 1 }, { w: 2 }] };
    const dibujo = leer(modulo, ['ida', 2]);
    expect(dibujo.enElPaso('ida', 1)).toBe(dibujo.enReposo);
  });

  it('sin decir nada se queda en reposo, sin nada señalado', () => {
    const dibujo = leer({ montaje: de }, ['ida', 2]);
    expect(estadoDe(dibujo.enReposo)).toEqual({ ordenador: null, chip: null, direccion: null });
    expect(dibujo.enElPaso('ida', 1)).toBe(dibujo.enReposo);
  });

  it('la función puede llamarse de otra manera, y lo que se dibuja puede no cambiar', () => {
    const conOtroNombre = { INICIAL: { q: 4 }, contar: () => 3, dosCeldas: de };
    expect(estadoDe(leer(conOtroNombre).enReposo)).toEqual({ q: 4 });
    const fijo = de('fijo');
    expect(leer({ montaje: fijo }).enReposo).toBe(fijo);
  });

  it('cada paso se monta una sola vez', () => {
    const dibujo = leer({ montaje: de, PASOS: { ida: [{ q: 1 }, { q: 2 }] } }, ['ida', 2]);
    expect(dibujo.enElPaso('ida', 1)).toBe(dibujo.enElPaso('ida', 1));
    expect(dibujo.enElPaso('ida', 7)).toBe(dibujo.enReposo);
  });

  it('un estado con el que no sale un montaje es un error, y no un hueco', () => {
    const montaje = (estado: { q: number }) => (estado.q === 2 ? null : de(estado));
    const dibujo = leer({ montaje, PASOS: { ida: [{ q: 1 }, { q: 2 }] } }, ['ida', 2]);
    expect(() => dibujo.enElPaso('ida', 1)).toThrow('no es un montaje');
  });
});
