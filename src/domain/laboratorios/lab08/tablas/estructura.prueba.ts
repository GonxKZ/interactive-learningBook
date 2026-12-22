import { describe, expect, it } from 'vitest';
import { trozosEnUso } from '../comun/asignador.ts';
import { estructura } from './estructura.ts';
import { mesaDeTablas } from './mesa.ts';
import { CLAVE_MAXIMA, clavesDe } from './modelo.ts';
import type { EstadoDeTabla } from './modelo.ts';

const [{ configuracion }] = mesaDeTablas.escenarios;

const montar = (inicial: readonly number[]): EstadoDeTabla =>
  estructura.montar({
    ...configuracion,
    estrategia: 'lineal',
    capacidad: 16,
    carga: 75,
    montonUsado: false,
    inicial,
    programa: [],
  }).datos;

describe('la tabla con la que empieza una escena', () => {
  it('se queda sin las claves que no valen y guarda las demás', () => {
    const datos = montar([5, -1, 7, 2.5, CLAVE_MAXIMA, 9]);
    expect(clavesDe(datos, datos.cabecera.tabla).toSorted((una, otra) => una - otra)).toEqual([5, 7, 9]);
    expect(datos.cabecera.n).toBe(3);
  });

  it('cuando crece devuelve la vieja: al final solo hay una en uso', () => {
    const { cabecera } = montar(Array.from({ length: 40 }, (_, clave) => clave));
    expect(cabecera.tabla.capacidad).toBe(64);
    expect(Object.keys(trozosEnUso(cabecera.monton))).toHaveLength(1);
  });
});
