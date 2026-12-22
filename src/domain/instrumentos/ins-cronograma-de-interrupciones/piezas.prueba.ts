import { describe, expect, it } from 'vitest';
import { conFuentes, correr, fuente } from './_pruebas/historias.ts';
import { iniciar } from './cronograma.ts';
import type { Estado } from './cronograma.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';

const partida = conFuentes([
  fuente('Lenta', { prioridad: 2, dura: 10 }),
  fuente('Urgente', { primera: 8, cada: 100 }),
]);
const tras = (pasos: number): Estado => correr(partida, pasos).estado;
const valores = (estado: Estado, ...ids: readonly string[]) => ids.map((id) => examinar(estado, id)?.valor);
const TODAS = [...PRIMER_NIVEL, 'controlador/fuente-0', 'controlador/fuente-1'];

describe('cómo está cada pieza', () => {
  it.each([
    [0, ['corre', '0, abierto', 'nadie espera', 'el programa', 'nada apilado', 'tranquila', 'tranquila']],
    [
      1,
      [
        'a medias',
        '0, abierto',
        '1 esperando',
        'apila',
        '8 palabras',
        'espera desde el instante 2',
        'tranquila',
      ],
    ],
    [
      2,
      [
        'a medias',
        '0, abierto',
        'nadie espera',
        'el manejador de «Lenta»',
        '8 palabras',
        'corre su manejador',
        'tranquila',
      ],
    ],
    [
      4,
      [
        'a medias',
        '0, abierto',
        'nadie espera',
        'el manejador de «Urgente»',
        '16 palabras',
        'su manejador está a medias',
        'corre su manejador',
      ],
    ],
    [
      5,
      [
        'a medias',
        '0, abierto',
        'nadie espera',
        'desapila',
        '16 palabras',
        'su manejador está a medias',
        'tranquila',
      ],
    ],
  ])('tras %i pasos', (pasos, esperado) => {
    expect(valores(tras(pasos), ...TODAS)).toEqual(esperado);
  });

  it('al encadenar, lo dice, y las ocho palabras siguen siendo del programa', () => {
    const { estado } = correr(conFuentes([fuente('A'), fuente('B')]), 3);
    expect(valores(estado, 'procesador', 'pila', 'pila/marco-0')).toEqual([
      'pasa de un manejador a otro',
      '8 palabras',
      'del programa',
    ]);
  });

  it('con las interrupciones cerradas, el programa y PRIMASK lo dicen', () => {
    const { estado } = correr(conFuentes([], { seccion: { desde: 2, dura: 3 } }), 1);
    expect(valores(estado, 'programa', 'mascara')).toEqual([
      'corre, con las interrupciones cerradas',
      '1, cerrado',
    ]);
    expect(examinar(estado, 'mascara')?.explicacion).toMatch(/^Con este bit a 1 no entra/u);
    expect(examinar(tras(0), 'mascara')?.explicacion).toMatch(/^Con este bit a 0 entra/u);
    expect(examinar(estado, 'programa')?.cifras?.map(({ valor }) => valor)).toEqual([
      '2 unidades',
      '3 unidades',
    ]);
    expect(examinar(tras(0), 'programa')?.cifras).toHaveLength(1);
  });
});

describe('la pila', () => {
  it('tiene un marco por cada cosa que se ha dejado a medias, y dice de quién es', () => {
    const estado = tras(4);
    expect(examinar(estado, 'pila')?.partes).toEqual(['pila/marco-0', 'pila/marco-1']);
    expect(valores(estado, 'pila/marco-0', 'pila/marco-1')).toEqual([
      'del programa',
      'del manejador de «Lenta»',
    ]);
    expect(['pila/marco-0', 'pila/marco-1'].map((id) => examinar(estado, id)?.relaciones[0]?.hacia)).toEqual([
      'programa',
      'procesador',
    ]);
    expect(examinar(estado, 'pila/marco-0')).toMatchObject({ padre: 'pila', nombre: 'Marco 1' });
  });
});

describe('las fuentes', () => {
  it('compiten entre sí solo cuando esperan las dos', () => {
    const { estado } = correr(conFuentes([fuente('A'), fuente('B')]), 1);
    const conQuien = (de: Estado) =>
      examinar(de, 'controlador/fuente-0')?.relaciones.flatMap(({ tipo, hacia }) =>
        tipo === 'compite' ? [hacia] : [],
      );
    expect(conQuien(estado)).toEqual(['controlador/fuente-1']);
    expect(conQuien(tras(1))).toEqual([]);
  });

  it('pueden estar corriendo y esperando a la vez', () => {
    const { estado } = correr(conFuentes([fuente('A', { primera: 1, cada: 7, dura: 10 })]), 3);
    expect(valores(estado, 'controlador/fuente-0')).toEqual([
      'corre su manejador, y hay otra petición apuntada desde el instante 8',
    ]);
  });

  it('cuentan lo que se ha perdido', () => {
    const cerrado = { seccion: { desde: 1, dura: 30 } };
    const perdiendo = (cada: number, pasos: number) =>
      examinar(correr(conFuentes([fuente('A', { cada })], cerrado), pasos).estado, 'controlador/fuente-0');
    expect(perdiendo(10, 2)?.explicacion).toMatch(/^Cuando pide paso/u);
    expect(perdiendo(10, 3)?.explicacion).toMatch(/^Ha pedido paso una vez con/u);
    expect(perdiendo(10, 4)?.explicacion).toMatch(/^Ha pedido paso 2 veces con/u);
    expect(perdiendo(10, 4)?.cifras?.map(({ valor }) => valor)).toEqual(['1', '0', '2', '0 unidades']);
  });

  it('el procesador dice en qué manejador está', () => {
    const esperas = (estado: Estado) =>
      examinar(estado, 'procesador')?.relaciones.flatMap(({ tipo, hacia }) =>
        tipo === 'espera' ? [hacia] : [],
      );
    expect(esperas(tras(4))).toEqual(['controlador/fuente-1']);
    expect(esperas(tras(0))).toEqual([]);
  });
});

it('lo que no existe no se puede examinar', () => {
  const quieto = iniciar(partida);
  for (const id of ['nada', 'controlador/fuente-2', 'pila/marco-0', 'pila/marco-x', 'x/controlador/fuente-0'])
    expect(examinar(quieto, id)).toBeNull();
});
