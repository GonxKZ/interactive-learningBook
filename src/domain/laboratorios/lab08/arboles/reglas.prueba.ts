/** Las reglas de cada estructura, con árboles rotos a propósito: cada una tiene que notar lo suyo y nada más. */
import { describe, expect, it } from 'vitest';
import { escribirMemoria, leerMemoria } from '../comun/grabadora.ts';
import { CAMPO, CLAVE, NEGRO, ROJO, claveDelNodo, clavesDe, hijoDelNodo, mirar } from './modelo.ts';
import type { EstadoDelArbol, Estrategia, Forma } from './modelo.ts';
import { dondeSeEncuentra, montar } from './planes.ts';
import { cumpleLasReglasDelColor, estaBienLleno, nadiePisaANadie, salenEnOrden } from './reglas.ts';

const forma = (estrategia: Estrategia, hijos = 4): Forma => ({
  estrategia,
  hijos,
  recambios: 0,
  semilla: 0,
  principio: 16,
});
const OCHO = [10, 20, 30, 40, 50, 60, 70, 80];

const con = (estado: EstadoDelArbol, cambios: Readonly<Record<number, number>>): EstadoDelArbol => ({
  ...estado,
  memoria: escribirMemoria({ ...leerMemoria(estado.memoria), ...cambios }),
});
const rotas = (estado: EstadoDelArbol): readonly string[] =>
  Object.entries({
    orden: salenEnOrden(estado),
    color: cumpleLasReglasDelColor(estado),
    lleno: estaBienLleno(estado),
    sitio: nadiePisaANadie(estado),
  }).flatMap(([regla, seCumple]) => (seCumple ? [] : [regla]));

describe('las reglas', () => {
  it.each(['rojinegro', 'b', 'ordenado'] as const)(
    'se cumplen en un %s bien hecho y en uno vacío',
    (estrategia) => {
      expect(rotas(montar(forma(estrategia), OCHO))).toEqual([]);
      expect(rotas(montar(forma(estrategia), []))).toEqual([]);
    },
  );

  it.each(['rojinegro', 'b'] as const)('en un %s, notan que la cuenta no sea la de verdad', (estrategia) => {
    const estado = montar(forma(estrategia), OCHO);
    expect(rotas({ ...estado, cabecera: { ...estado.cabecera, n: 9 } })).toEqual(['orden']);
  });
});

describe('en el rojinegro', () => {
  const arbol = montar(forma('rojinegro'), OCHO);
  const nodo = (clave: number): number => dondeSeEncuentra(arbol, clave) ?? 0;
  const color = (clave: number): number => mirar(arbol.memoria, nodo(clave) + CAMPO.color);

  it('con ocho claves en orden, la raíz es la 40 y son rojas la 20, la 60 y la 80', () => {
    expect(arbol.cabecera.raiz).toBe(nodo(40));
    expect(OCHO.filter((clave) => color(clave) === ROJO)).toEqual([20, 60, 80]);
  });

  it.each([
    ['la raíz roja', { [nodo(40) + CAMPO.color]: ROJO }],
    ['dos rojas seguidas', { [nodo(70) + CAMPO.color]: ROJO }],
    ['un camino con un negro de más', { [nodo(80) + CAMPO.color]: NEGRO }],
    ['una madre cambiada', { [nodo(80) + CAMPO.padre]: nodo(60) }],
  ])('nota %s', (_, cambios) => {
    expect(rotas(con(arbol, cambios))).toEqual(['color']);
  });

  it('nota dos claves en el orden que no es, y dos iguales', () => {
    expect(rotas(con(arbol, { [nodo(80) + CAMPO.clave]: 65 }))).toEqual(['orden']);
    expect(rotas(con(arbol, { [nodo(80) + CAMPO.clave]: 70 }))).toEqual(['orden']);
  });
});

describe('en el B-tree', () => {
  const arbol = montar(forma('b'), OCHO);
  const { raiz } = arbol.cabecera;
  const hijo = (orden: number): number => mirar(arbol.memoria, hijoDelNodo(arbol.forma, raiz, orden));

  it('con ocho claves en orden, la raíz tiene tres y la última hoja, dos', () => {
    expect(clavesDe(arbol)).toEqual(OCHO);
    expect([0, 1, 2].map((orden) => mirar(arbol.memoria, claveDelNodo(raiz, orden)))).toEqual([20, 40, 60]);
    expect([0, 1, 2, 3].map((orden) => mirar(arbol.memoria, hijo(orden)))).toEqual([1, 1, 1, 2]);
  });

  it('nota una hoja sin claves', () => {
    const vacia = con(arbol, { [hijo(0)]: 0 });
    expect(rotas({ ...vacia, cabecera: { ...arbol.cabecera, n: 7 } })).toEqual(['lleno']);
  });

  it('nota una hoja más abajo que las demás', () => {
    // La raíz pasa a tener por primer hijo un nodo de dentro, con las mismas claves.
    const alto = montar(forma('b'), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const deAbajo = mirar(alto.memoria, hijoDelNodo(alto.forma, alto.cabecera.raiz, 0));
    const primera = mirar(alto.memoria, hijoDelNodo(alto.forma, deAbajo, 0));
    const cojo = con(alto, { [hijoDelNodo(alto.forma, alto.cabecera.raiz, 0)]: primera });
    expect(estaBienLleno(alto)).toBe(true);
    expect(estaBienLleno(cojo)).toBe(false);
  });

  it('nota dos padres para la misma hoja', () => {
    expect(rotas(con(arbol, { [hijoDelNodo(arbol.forma, raiz, 0)]: hijo(1) }))).toContain('sitio');
  });
});

describe('en el array', () => {
  it('nota dos claves cambiadas de sitio', () => {
    const array = montar(forma('ordenado'), OCHO);
    const { raiz } = array.cabecera;
    expect(rotas(con(array, { [raiz]: 20, [raiz + CLAVE]: 10 }))).toEqual(['orden']);
  });
});
