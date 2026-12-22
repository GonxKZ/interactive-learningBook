import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import type { Estado } from './estado.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Configuracion, Familia, Modo } from './tipos.ts';

const FAMILIAS: readonly Familia[] = ['forma', 'forma-y-nombrado', 'nombrado-y-forma'];
const MODOS: readonly Modo[] = [
  { lenguaje: 'c', llamada: 'tabla' },
  { lenguaje: 'c', llamada: 'funcion-en-el-objeto' },
  { lenguaje: 'c', llamada: 'directa' },
  { lenguaje: 'cpp', llamada: 'virtual' },
  { lenguaje: 'cpp', llamada: 'final' },
  { lenguaje: 'cpp', llamada: 'plantilla' },
  { lenguaje: 'cpp', llamada: 'function' },
  { lenguaje: 'java', llamada: 'virtual' },
  { lenguaje: 'java', llamada: 'final' },
  { lenguaje: 'rust', llamada: 'dyn' },
  { lenguaje: 'rust', llamada: 'generico' },
];

const con = (modo: Modo, familia: Familia, ajuste = true): Configuracion => ({
  franjas: [modo],
  figuras: [
    { tipo: 'circulo', medidas: [1.5] },
    { tipo: 'triangulo', medidas: [4, 2] },
  ],
  operaciones: 2,
  familia,
  ajuste,
});

const terminar = (configuracion: Configuracion): Estado => {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
};

const todas = (estado: Estado): readonly PiezaViva[] => {
  const abrir = (id: string): readonly PiezaViva[] => {
    const pieza = motor.examinar(estado, id);
    return pieza === null ? [] : [pieza, ...pieza.partes.flatMap(abrir)];
  };
  return motor.piezas(estado).flatMap(abrir);
};

const VARIANTES = MODOS.flatMap((modo) => FAMILIAS.map((familia) => ({ modo, familia })));

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    await expect(leerMesa(mesa)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  it('cada pieza explica qué es, siempre con el mismo texto para lo mismo', async () => {
    const textos = new Set(
      [
        ...VARIANTES.map(({ modo, familia }) => con(modo, familia)),
        con({ lenguaje: 'cpp', llamada: 'virtual' }, 'nombrado-y-forma', false),
      ]
        .flatMap((configuracion) => todas(motor.iniciar(configuracion)))
        .map(
          ({ id, nombre, explicacion }) =>
            `${id.split('/')[0] ?? ''} · ${nombre.replaceAll(/\d+/gu, 'N')}\n  ${explicacion}`,
        ),
    );
    await expect(`${[...textos].toSorted().join('\n')}\n`).toMatchFileSnapshot('_pruebas/piezas.txt');
  });
});

describe('la memoria y las instrucciones de cada franja', () => {
  it('son las que se han comparado con los compiladores', async () => {
    const hojas = VARIANTES.map(({ modo, familia }) => {
      const estado = terminar(con(modo, familia));
      const examinar = (id: string): PiezaViva | null => motor.examinar(estado, id);
      const instrucciones = estado.franjas.flatMap(({ mundo }) =>
        mundo.funciones.flatMap(({ nombre, ordenes }) =>
          ordenes.map((orden) => `${nombre}: ${orden.tipo} ${orden.instrucciones.join('; ')}`),
        ),
      );
      return [
        `## ${modo.lenguaje} ${modo.llamada}, ${familia}`,
        ...motor.piezas(estado).flatMap((id) => leerPiezas(examinar, id)),
        ...instrucciones,
      ].join('\n');
    });
    await expect(`${hojas.join('\n\n')}\n`).toMatchFileSnapshot('_pruebas/memoria.txt');
  });
});
