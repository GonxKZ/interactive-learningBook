import { describe, expect, it } from 'vitest';
import type { Pieza } from './anatomia.ts';
import { vinculosQueLlegan } from './lamina.ts';
import type { Lamina } from './lamina.ts';
import type { Relacion } from './relacion.ts';

const pieza = (id: string, padre: string | null = null): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
});

const lamina = (id: Lamina['id'], piezas: readonly Pieza[], relaciones: readonly Relacion[]): Lamina => ({
  id,
  titulo: id,
  pregunta: '¿?',
  omite: ['nada'],
  fuentes: [{ recurso: 'r', lugar: 'p. 1' }],
  piezas,
  relaciones,
  recorridos: [],
});

const l2AlimentaLineas: Relacion = {
  tipo: 'alimenta',
  desde: 'l2',
  hacia: 'lineas',
  enLamina: 'lam-l1',
  explicacion: 'Rellena las líneas que faltan',
};

describe('vínculos que llegan desde otras láminas', () => {
  const l1 = lamina(
    'lam-l1',
    [pieza('cache'), pieza('lineas', 'cache')],
    [
      {
        tipo: 'copia',
        desde: 'lineas',
        hacia: 'bloque',
        enLamina: 'lam-memoria',
        explicacion: 'Guarda una copia',
      },
    ],
  );
  const l2 = lamina('lam-l2', [pieza('l2')], [l2AlimentaLineas]);
  const memoria = lamina('lam-memoria', [pieza('bloque')], []);

  it('se ven desde la pieza de destino, como vínculos que llegan de la otra lámina', () => {
    expect(vinculosQueLlegan([l1, l2, memoria], 'lam-l1')).toEqual(
      new Map([['lineas', [{ relacion: l2AlimentaLineas, otra: 'l2', lamina: 'lam-l2', sentido: 'llega' }]]]),
    );
  });

  it('los que salen de la lámina no son de los que llegan', () => {
    expect(vinculosQueLlegan([l1, l2, memoria], 'lam-l2').size).toBe(0);
    expect([...vinculosQueLlegan([l1, l2, memoria], 'lam-memoria').keys()]).toEqual(['bloque']);
  });

  it('se reúnen los de todas las láminas, en el orden en que se dan', () => {
    const l3 = lamina('lam-l3', [pieza('l3')], [{ ...l2AlimentaLineas, desde: 'l3', tipo: 'invalida' }]);
    expect(
      vinculosQueLlegan([l3, l1, l2], 'lam-l1')
        .get('lineas')
        ?.map(({ otra, lamina: de }) => [de, otra]),
    ).toEqual([
      ['lam-l3', 'l3'],
      ['lam-l2', 'l2'],
    ]);
  });

  it('ignora los que apuntan a una pieza que no existe o a la lámina de la que salen', () => {
    const rota = lamina(
      'lam-rota',
      [pieza('x')],
      [
        { ...l2AlimentaLineas, desde: 'x', hacia: 'no-existe' },
        { ...l2AlimentaLineas, desde: 'x', hacia: 'x', enLamina: 'lam-rota' },
      ],
    );
    expect(vinculosQueLlegan([l1, rota], 'lam-l1').size).toBe(0);
    expect(vinculosQueLlegan([l1, rota], 'lam-rota').size).toBe(0);
  });

  it('una lámina que no está en la lista no recibe nada', () => {
    expect(vinculosQueLlegan([l1, l2], 'lam-desconocida').size).toBe(0);
  });
});
