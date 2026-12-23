/**
 * La máquina SIMT frente a lo que hizo la RTX 4070 Laptop con los mismos kernels (`contrastar.ts`). No necesita
 * la GPU: compara lo que hace el modelo con el resumen de lo que se midió.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { KERNELS } from '#dominio/laboratorios/lab12/simt/kernels.ts';
import { mesaDeSimt } from '#dominio/laboratorios/lab12/simt/mesa.ts';
import {
  camino,
  casos,
  comparable,
  dejaBuclesAMedias,
  ejecutarModelo,
  llevaAtomicosEnUnBucle,
  resumir,
} from './casos.ts';

const medido = z
  .object({
    herramientas: z.object({ capacidad: z.string() }),
    alAzar: z.number(),
    conSalidas: z.number(),
    /** Saltos que deja nvcc en cada kernel de la mesa, compilado sin apuntar nada. */
    saltos: z.record(z.string(), z.number()),
    kernels: z.array(
      z.object({
        nombre: z.string(),
        fuente: z.string(),
        memoria: z.string(),
        camino: z.string().nullable(),
        mascaras: z.string().nullable(),
      }),
    ),
  })
  .parse(JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8')));

const mascarasDe = (trazas: readonly (readonly string[])[]): string =>
  resumir(trazas.map((traza) => traza.join(' ')).join('\n'));

const comparados = casos(medido.alAzar, medido.conSalidas).map((caso, posicion) => {
  const { final, trazas } = ejecutarModelo(caso, 'por-hilo');
  return {
    caso,
    nombre: caso.nombre,
    fuente: resumir(caso.fuente),
    memoria: resumir(final.global.map((vector) => vector.join(' ')).join('\n')),
    mascaras: mascarasDe(trazas),
    camino: resumir(camino(trazas)),
    deLaGpu: medido.kernels[posicion],
  };
});

const medidas = comparados.filter(({ caso }) => comparable(caso));
const agrupaDistinto = ({ mascaras, deLaGpu }: (typeof comparados)[number]): boolean =>
  mascaras !== deLaGpu?.mascaras;
const ficha = [...mesaDeSimt.ficha.representa, ...mesaDeSimt.ficha.omite].join(' ');

describe('la máquina SIMT frente a la RTX 4070', () => {
  it('se midieron los kernels que hay ahora en el repositorio', () => {
    expect(medido.herramientas.capacidad).toBe('8.9');
    expect(medido.kernels.map(({ nombre, fuente }) => [nombre, fuente])).toEqual(
      comparados.map(({ nombre, fuente }) => [nombre, fuente]),
    );
  });

  it('cada kernel deja en la memoria lo mismo que en la GPU', () => {
    const distintos = comparados.filter(({ memoria, deLaGpu }) => memoria !== deLaGpu?.memoria);
    expect(distintos.map(({ nombre }) => nombre)).toEqual([]);
  });

  it('cada carril pasa por las mismas sentencias que en la GPU', () => {
    const distintos = medidas.filter((uno) => uno.camino !== uno.deLaGpu?.camino);
    expect(distintos.map(({ nombre }) => nombre)).toEqual([]);
    expect(comparados.length - medidas.length).toBe(1);
  });

  it('la ficha dice en cuántos kernels van los mismos carriles que en la GPU', () => {
    const corrientes = medidas.filter(
      ({ caso }) => !dejaBuclesAMedias(caso) && !llevaAtomicosEnUnBucle(caso),
    );
    expect(corrientes.filter(agrupaDistinto).map(({ nombre }) => nombre)).toEqual([]);
    expect(ficha).toContain(`son los mismos en los ${corrientes.length} kernels`);
  });

  it('la ficha dice en cuántos agrupa distinto nvcc cuando alguien deja un bucle a medias', () => {
    const aMedias = medidas.filter(({ caso }) => dejaBuclesAMedias(caso) && !llevaAtomicosEnUnBucle(caso));
    const distintos = aMedias.filter(agrupaDistinto);
    expect(ficha).toContain(`en ${distintos.length} de ${aMedias.length} kernels`);
    expect(distintos.map(({ nombre }) => nombre)).toContain('buscar');
  });

  it('la ficha dice en cuántos no se juntan los carriles si hay un atómico dentro de un bucle', () => {
    const conAtomicos = medidas.filter(({ caso }) => llevaAtomicosEnUnBucle(caso));
    const distintos = conAtomicos.filter(agrupaDistinto);
    expect(ficha).toContain(`en ${distintos.length} de ${conAtomicos.length}`);
  });

  it('a los kernels que separan a los carriles nvcc les deja el salto', () => {
    expect(Object.keys(medido.saltos)).toEqual(Object.keys(KERNELS));
    for (const nombre of ['pares', 'mitades', 'relevo'])
      expect(medido.saltos[nombre], nombre).toBeGreaterThan(0);
  });

  it('la planificación no cambia las máscaras de un kernel que no espera a nadie', () => {
    const distintos = medidas.filter(
      ({ caso, mascaras }) => mascarasDe(ejecutarModelo(caso, 'pila').trazas) !== mascaras,
    );
    expect(distintos.map(({ nombre }) => nombre)).toEqual([]);
  }, 60_000);
});
