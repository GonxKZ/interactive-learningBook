import { describe, expect, it } from 'vitest';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { nombrado } from './_pruebas/libro-pequeno.ts';
import { leerConsulta } from './consulta.ts';
import { crearEncajador } from './encaje.ts';
import { escribirIndice, leerIndice } from './formato.ts';
import { crearNombres } from './nombres.ts';
import { PARECIDO, crearVocabulario } from './vocabulario.ts';

/** Compara una consulta con varios nombres a la vez, cada uno en su fila. */
function comparar(consulta: string, ...titulos: readonly string[]) {
  const indice = leerIndice(
    escribirIndice(titulos.map((titulo, cual) => nombrado(`termino:t${cual}` satisfies Elemento, titulo))),
  );
  const nombres = crearNombres(indice);
  const leida = leerConsulta(consulta, crearVocabulario(nombres.formas));
  const encajador = crearEncajador(leida, nombres, titulos.length);
  const textos = indice.filas.map(({ titulo }) => titulo);
  const encajan = textos.map((texto, fila) => encajador.encajar(texto, fila));
  const porBuscada = (leer: (fila: number, buscada: number) => number) =>
    textos.map((_, fila) => leida.buscadas.map((__, buscada) => leer(fila, buscada)));
  return {
    encajan,
    encajador,
    parecidos: porBuscada(encajador.parecido),
    posiciones: porBuscada(encajador.posicion),
    coberturas: textos.map((_, fila) => encajador.cobertura(fila)),
    cubiertas: textos.map((_, fila) => [...encajador.cubiertas(fila)].toSorted((a, b) => a - b)),
    otraVez: (texto: number, fila: number) => encajador.encajar(textos[texto] ?? -1, fila),
  };
}

describe('dónde está cada palabra buscada', () => {
  it('se apunta en su fila, y lo que no está vale cero y no tiene sitio', () => {
    const { encajan, parecidos, posiciones, cubiertas } = comparar(
      'memoria virtual',
      'tabla',
      'la memoria virtual',
      'memoria',
    );
    expect(encajan).toEqual([false, true, true]);
    expect(parecidos).toEqual([
      [0, 0],
      [1, 1],
      [1, 0],
    ]);
    expect(posiciones).toEqual([
      [-1, -1],
      [1, 2],
      [0, -1],
    ]);
    expect(cubiertas).toEqual([[], [1, 2], [0]]);
  });

  it('usar una fila otra vez borra lo que había, y solo en esa', () => {
    const { otraVez, encajador } = comparar('memoria virtual', 'memoria virtual', 'virtual memoria', 'tabla');
    expect(otraVez(2, 0)).toBe(false);
    expect([0, 1].map((buscada) => encajador.posicion(0, buscada))).toEqual([-1, -1]);
    expect(encajador.cobertura(0)).toBe(0);
    expect([0, 1].map((buscada) => encajador.posicion(1, buscada))).toEqual([1, 0]);
    expect(otraVez(2, 1)).toBe(false);
    expect([...encajador.cubiertas(1)]).toEqual([]);
  });

  it('vale la mejor de las veces que sale', () => {
    const { parecidos, posiciones } = comparar('table', 'tables table', 'table tables');
    expect(parecidos).toEqual([[1], [1]]);
    expect(posiciones).toEqual([[1], [0]]);
  });
});

describe('palabras partidas, juntas y abreviadas', () => {
  it('lo que se escribe junto puede ser dos palabras seguidas, y en ese orden', () => {
    const { parecidos, cubiertas } = comparar(
      'tabla lockfree ',
      'cola lock free',
      'free lock',
      'lock',
      'cola lock y free',
    );
    expect(parecidos.map(([, segunda]) => segunda)).toEqual([PARECIDO.junta, 0, 0, 0]);
    expect(cubiertas[0]).toEqual([1, 2]);
  });

  it('una palabra al final de un nombre no se junta con la primera del siguiente', () => {
    const { encajan } = comparar('lockfree ', 'cola lock', 'free');
    expect(encajan).toEqual([false, false]);
  });

  it('dos palabras de la consulta pueden ser una del nombre: cuentan las dos', () => {
    const { parecidos, posiciones } = comparar('la swiss table ', 'mapa', 'una swisstable');
    expect(parecidos[1]).toEqual([0, PARECIDO.junta, PARECIDO.junta]);
    expect(posiciones[1]).toEqual([-1, 1, 1]);
    expect(posiciones[0]).toEqual([-1, -1, -1]);
  });

  it('un trozo de una palabra junta vale menos que la palabra entera', () => {
    const { parecidos, posiciones } = comparar('mapa table ', 'una SwissTable', 'SwissTable table');
    expect(parecidos.map(([, segunda]) => segunda)).toEqual([PARECIDO.parte, 1]);
    expect(posiciones.map(([, segunda]) => segunda)).toEqual([1, 1]);
  });

  it('una abreviatura cubre todas las palabras de las que tiene la inicial', () => {
    const { parecidos, cubiertas } = comparar(
      'clase vtable ',
      'la virtual table',
      'table',
      'la otra table',
      'virtual y table',
    );
    expect(parecidos[0]).toEqual([0, PARECIDO.abreviada]);
    // En los demás solo se parece a «table», con una letra de más.
    expect(cubiertas).toEqual([[1, 2], [0], [2], [2]]);
  });
});

describe('qué parte del nombre cubre la consulta', () => {
  it('cuentan las palabras con significado', () => {
    expect(comparar('memoria', 'memoria', 'la memoria', 'memoria virtual', 'virtual').coberturas).toEqual([
      1, 1, 0.5, 0,
    ]);
    expect(comparar('memoria virtual', 'la memoria virtual', 'virtual').coberturas).toEqual([1, 1]);
  });

  it('una palabra pequeña que puede faltar no cubre nada', () => {
    const { encajan, coberturas } = comparar('la memoria', 'la tabla', 'la de');
    expect(encajan).toEqual([true, true]);
    expect(coberturas).toEqual([0, 0]);
  });

  it('en un nombre hecho solo de palabras pequeñas cuentan ellas', () => {
    expect(comparar('la', 'la', 'de la', 'la de los').coberturas).toEqual([1, 1 / 2, 1 / 3]);
  });
});
