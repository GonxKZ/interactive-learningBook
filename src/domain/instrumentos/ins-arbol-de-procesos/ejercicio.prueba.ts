/** Lo que el capítulo «procesos» le pide al lector que consiga en la escena «Escribe tu orden». */
import { describe, expect, it } from 'vitest';
import { avanzar, iniciar, puedenAvanzar } from './maquina.ts';
import type { Estado } from './maquina.ts';

const frutas = [{ nombre: 'frutas.txt', lineas: ['pera', 'uva', 'pera'] }];
const partida = (orden: string): Estado =>
  iniciar({ orden, archivos: frutas, olvidaCerrar: false, capacidad: 4 });

const contenido = (estado: Estado, nombre: string): readonly string[] | undefined =>
  estado.archivos.find((archivo) => archivo.nombre === nombre)?.lineas;

/** Avanza a `pid` mientras pueda; si no puede, a quien pueda. */
function dandoPrioridad(estado: Estado, pid: number, hasta: (estado: Estado) => boolean): Estado {
  let actual = estado;
  while (!hasta(actual)) {
    const pueden = puedenAvanzar(actual);
    const siguiente = pueden.includes(pid) ? pid : pueden[0];
    if (siguiente === undefined) return actual;
    actual = avanzar(actual, siguiente).estado;
  }
  return actual;
}
const nunca = (): boolean => false;

describe('el ejercicio «Quién abre cada cosa»', () => {
  it('deja crear el archivo de salida antes de que sort lea nada', () => {
    const estado = dandoPrioridad(
      partida('sort < frutas.txt | uniq > unicas.txt'),
      102,
      (actual) => contenido(actual, 'unicas.txt') !== undefined,
    );
    expect(contenido(estado, 'unicas.txt')).toEqual([]);
    expect(estado.procesos.find(({ pid }) => pid === 101)?.nombre).toBe('bash');
    expect(contenido(dandoPrioridad(estado, 102, nunca), 'unicas.txt')).toEqual(['pera', 'uva']);
  });

  it('sale bien o mal según quién llegue antes si la entrada y la salida son el mismo archivo', () => {
    const orden = 'sort < frutas.txt | uniq > frutas.txt';
    expect(contenido(dandoPrioridad(partida(orden), 101, nunca), 'frutas.txt')).toEqual(['pera', 'uva']);
    expect(contenido(dandoPrioridad(partida(orden), 102, nunca), 'frutas.txt')).toEqual([]);
  });
});
