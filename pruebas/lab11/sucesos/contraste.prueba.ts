/**
 * El laboratorio frente a Linux. Las respuestas guardadas salen de `generar.ts`, que se las pregunta a epoll,
 * a io_uring y a un servidor de verdad; aquí se vuelven a calcular con el motor y tienen que ser las mismas.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { MIB_POR_PILA } from '#dominio/laboratorios/lab11/sucesos/piezas.ts';
import { inventarCaso, responder } from './avisos.ts';
import { MONTAJES_DE_LAS_ESCENAS, enElLaboratorio, inventarMontaje } from './montajes.ts';

const resultados = z
  .object({
    avisos: z.object({
      casos: z.number(),
      ordenesPorCaso: z.number(),
      distintosPorSocketpair: z.number(),
      distintosPorTcp: z.number(),
      respuestas: z.array(z.string()),
    }),
    archivos: z.array(z.string()),
    servidor: z.object({
      repeticiones: z.number(),
      montajes: z.array(
        z.object({
          nombre: z.string(),
          veces: z.number(),
          linux: z.object({
            contesta: z.array(z.number()),
            llamadas: z.number(),
            despertares: z.number(),
          }),
        }),
      ),
    }),
    pilaEnBytes: z.number(),
  })
  .parse(JSON.parse(readFileSync(new URL('resultados.json', import.meta.url), 'utf8')));

describe('el orden de los avisos', () => {
  const { casos, ordenesPorCaso, distintosPorSocketpair, distintosPorTcp, respuestas } = resultados.avisos;

  it('fue el mismo en todos los casos que se preguntaron, por socketpair y por TCP', () => {
    expect(casos).toBeGreaterThanOrEqual(3000);
    expect([distintosPorSocketpair, distintosPorTcp]).toEqual([0, 0]);
  });

  it('sigue siendo el que contestó Linux en los casos guardados', () => {
    expect(respuestas.length).toBeGreaterThanOrEqual(150);
    expect(respuestas.map((_, i) => responder(inventarCaso(i + 1, ordenesPorCaso)))).toEqual(respuestas);
  });
});

describe('el servidor de verdad con las mismas llegadas', () => {
  const { montajes, repeticiones } = resultados.servidor;
  const conocidos = new Map(montajes.map((uno) => [uno.nombre, uno]));

  it.each(MONTAJES_DE_LAS_ESCENAS)('$nombre', (montaje) => {
    expect(enElLaboratorio(montaje)).toEqual(conocidos.get(montaje.nombre)?.linux);
  });

  it('y también con servidores al azar', () => {
    const alAzar = montajes.slice(MONTAJES_DE_LAS_ESCENAS.length);
    expect(alAzar.length).toBeGreaterThanOrEqual(40);
    const suyos = alAzar.map((_, i) => inventarMontaje(i + 1));
    expect(suyos.map(({ nombre }) => nombre)).toEqual(alAzar.map(({ nombre }) => nombre));
    expect(suyos.map(enElLaboratorio)).toEqual(alAzar.map(({ linux }) => linux));
  });

  it('lo guardado es lo que hizo la mayoría de las veces, y no una casualidad', () => {
    for (const { veces } of montajes) expect(veces * 2).toBeGreaterThan(repeticiones);
  });
});

it('Linux no deja vigilar un archivo con epoll, y sí leerlo con io_uring', () => {
  expect(resultados.archivos).toContain('epoll_ctl EPERM');
  expect(resultados.archivos).toContain('io_uring read ok');
});

it('la pila de un hilo es la que dice la pieza', () => {
  expect(resultados.pilaEnBytes).toBe(MIB_POR_PILA * 1024 * 1024);
});
