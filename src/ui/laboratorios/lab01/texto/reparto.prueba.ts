import { describe, expect, it } from 'vitest';
import type { ConfiguracionDeTexto, EstadoDeTexto } from '#dominio/laboratorios/lab01/texto/estado.ts';
import { puntosDe } from '#dominio/laboratorios/lab01/texto/programa.ts';
import { historia } from './_pruebas/historia.ts';
import {
  byteALaVista,
  byteQueToca,
  comoVaLaLinea,
  letraDeCadaByte,
  letrasDelTexto,
  loQueQueda,
  puntoQueToca,
  sobreDe,
} from './reparto.ts';

const enieEnUtf8: ConfiguracionDeTexto = {
  entrada: { clase: 'texto', texto: 'añ' },
  lineas: [
    { clase: 'escribe', codificacion: 'utf-8' },
    { clase: 'lee', codificacion: 'utf-8', alFallar: 'parar' },
  ],
};
const estados = (configuracion: ConfiguracionDeTexto): readonly EstadoDeTexto[] =>
  historia(configuracion).map(({ estado }) => estado);

describe('los sobres', () => {
  it('la solapa dice si un byte abre una letra o la sigue', () => {
    expect([0x61, 0xc3, 0xe2, 0xf0, 0xb1, 0xff].map((byte) => sobreDe(byte))).toEqual([
      { papel: 'abre', marca: '0', carga: '1100001' },
      { papel: 'abre', marca: '110', carga: '00011' },
      { papel: 'abre', marca: '1110', carga: '0010' },
      { papel: 'abre', marca: '11110', carga: '000' },
      { papel: 'sigue', marca: '10', carga: '110001' },
      { papel: 'ninguno', marca: '11111111', carga: '' },
    ]);
  });
});

describe('lo que va junto', () => {
  it('los puntos que se ven como una letra', () => {
    expect(letrasDelTexto(puntosDe('ae\u0301👍🏽'))).toEqual([[0], [1, 2], [3, 4]]);
    expect(letrasDelTexto([])).toEqual([]);
  });

  it('los bytes de cada letra, al escribir y mientras se leen', () => {
    expect(estados(enieEnUtf8).map((estado) => letraDeCadaByte(estado))).toEqual([
      [],
      [0],
      [0, 1, 1],
      [0, null, null],
      [0, 1, null],
      [0, 1, 1],
    ]);
  });
});

describe('por dónde va', () => {
  it('el punto que toca escribir y el byte que toca leer', () => {
    const todos = estados(enieEnUtf8);
    expect(todos.map((estado) => puntoQueToca(estado))).toEqual([0, 1, null, null, null, null]);
    expect(todos.map((estado) => byteQueToca(estado))).toEqual([null, null, 0, 1, 2, null]);
    expect(todos.map((estado) => byteALaVista(estado))).toEqual([0, 0, 0, 1, 2, 0]);
  });

  it('al acabar de escribir, el último byte se queda a la vista', () => {
    const [escribir] = enieEnUtf8.lineas;
    if (escribir === undefined) throw new Error('El programa no tiene líneas');
    const todos = estados({ ...enieEnUtf8, lineas: [escribir] });
    expect(todos.map(({ bytes }) => bytes.length)).toEqual([0, 1, 3]);
    expect(todos.map((estado) => byteALaVista(estado))).toEqual([0, 0, 2]);
  });

  it('una línea está hecha, le toca, falta o se ha parado', () => {
    const roto = estados({
      entrada: { clase: 'bytes', bytes: [0xff] },
      lineas: [
        { clase: 'lee', codificacion: 'utf-8', alFallar: 'parar' },
        { clase: 'escribe', codificacion: 'utf-8' },
      ],
    }).at(-1);
    const [primero] = estados(enieEnUtf8);
    if (roto === undefined || primero === undefined) throw new Error('El programa no tiene pasos');
    expect([0, 1].map((numero) => comoVaLaLinea(roto, numero))).toEqual(['parada', 'pendiente']);
    expect([0, 1].map((numero) => comoVaLaLinea(primero, numero))).toEqual(['toca', 'pendiente']);
    expect([0, 1].map((numero) => comoVaLaLinea({ ...primero, linea: 2 }, numero))).toEqual([
      'hecha',
      'hecha',
    ]);
  });
});

it('dice por qué lados queda algo sin ver, sin contar un píxel de redondeo', () => {
  const [cabe, hay] = [100, 250];
  expect([0, 1, 60, 149, 150].map((visto) => loQueQueda({ visto, cabe, hay }))).toEqual([
    { antes: false, despues: true },
    { antes: false, despues: true },
    { antes: true, despues: true },
    { antes: true, despues: false },
    { antes: true, despues: false },
  ]);
  expect(loQueQueda({ visto: 0, cabe, hay: cabe })).toEqual({ antes: false, despues: false });
});
