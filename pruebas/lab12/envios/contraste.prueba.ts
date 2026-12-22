/**
 * Lo que predice la mesa `envios` contra lo que tardó la GPU. Los tiempos están en `medido.json`, que escribe
 * `contrastar.ts` en la máquina del libro: esta prueba no necesita la GPU.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { ESCENAS } from '#dominio/laboratorios/lab12/envios/escenas.ts';
import { aFrecuencia } from '#dominio/laboratorios/lab12/envios/maquina.ts';
import { MEDIDAS } from '#dominio/laboratorios/lab12/envios/medidas.ts';
import type { Plan } from '#dominio/laboratorios/lab12/envios/programa.ts';
import { cuantoTarda, ejecutar, empezar } from '#dominio/laboratorios/lab12/envios/simulacion.ts';
import { huella, mediana } from '../comun/gpu.ts';
import { casos, huellaDeLosCasos } from './casos.ts';
import { medicionDe } from './medicion.ts';

const medido = z
  .object({
    huella: z.string(),
    entorno: z.object({
      procesador: z.string(),
      sistema: z.string(),
      compilador: z.string(),
      opciones: z.string(),
      aislamiento: z.string(),
      cargaInicial: z.number(),
      fecha: z.string(),
    }),
    huellaDeLosParametros: z.string(),
    alAzar: z.number(),
    huellaDeLosCasos: z.string(),
    ns: z.array(z.array(z.number())),
    mhz: z.array(z.array(z.number())),
    viejos: z.array(z.number()),
  })
  .parse(JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8')));

const lista = casos(medido.alAzar);

/** Cada plan medido con lo que predice el motor a la frecuencia que llevaba la GPU en esa repetición. */
const comparados = lista.flatMap(({ grupo, plan }, i) => {
  const repeticiones = medido.ns[i] ?? [];
  const real = Math.min(...repeticiones);
  const mhz = medido.mhz[i]?.[repeticiones.indexOf(real)];
  if (mhz === undefined) return [];
  const previsto = cuantoTarda(plan, aFrecuencia(MEDIDAS, mhz));
  return [{ grupo, plan, real, previsto, error: previsto / real - 1 }];
});

const errores = (cuales: typeof comparados): number[] =>
  cuales.map(({ error }) => Math.abs(error)).sort((a, b) => a - b);
const percentil = (cuales: typeof comparados, parte: number): number => {
  const ordenados = errores(cuales);
  return ordenados[Math.floor((ordenados.length - 1) * parte)] ?? Number.NaN;
};

/** Un plan escrito siempre igual, para poder comparar dos. */
const comoTexto = ({ memoria, bytes, trozos, streams, calculo, espera, usar }: Plan): string =>
  JSON.stringify([memoria, bytes, trozos, streams, calculo, espera, usar]);

describe('la mesa de los envíos contra la GPU', () => {
  it('compara los planes y los programas que se midieron, y no otros', () => {
    expect(huella(new URL('./tuberia.cu', import.meta.url))).toBe(medido.huella);
    expect(huella(new URL('./parametros.cu', import.meta.url))).toBe(medido.huellaDeLosParametros);
    expect(huellaDeLosCasos(lista)).toBe(medido.huellaDeLosCasos);
    expect(medido.ns).toHaveLength(lista.length);
    // Los que faltan son los que no se pudieron repetir con el enlace a su velocidad.
    expect(comparados.length).toBeGreaterThan(0.8 * lista.length);
  });

  it('la curva que se dibuja sale de esos mismos tiempos', () => {
    const guardada: unknown = JSON.parse(readFileSync(new URL('./medidas.json', import.meta.url), 'utf8'));
    expect(guardada).toEqual(medicionDe(medido));
  });

  it('la mitad de los planes se desvía menos de un 8 %, y nueve de cada diez, menos de un 25 %', () => {
    expect(percentil(comparados, 0.5)).toBeLessThan(0.08);
    expect(percentil(comparados, 0.9)).toBeLessThan(0.25);
  });

  it('no tira siempre hacia el mismo lado', () => {
    expect(Math.abs(mediana(comparados.map(({ error }) => error)))).toBeLessThan(0.05);
  });

  it('acierta con las historias de las escenas que están entre los planes medidos', () => {
    const historias = ESCENAS.flatMap(({ configuracion, ...escena }) => [
      configuracion,
      ...('comparar' in escena ? [escena.comparar.configuracion] : []),
    ]).map(comoTexto);
    const suyas = comparados.filter(({ plan }) => historias.includes(comoTexto(plan)));
    expect(suyas.length).toBeGreaterThanOrEqual(6);
    expect(percentil(suyas, 1)).toBeLessThan(0.2);
  });

  it('acierta cuántos resultados se usan antes de llegar si no se espera', () => {
    const sinEsperar = lista.flatMap(({ plan }, i) => {
      const vistos = medido.viejos[i];
      const hay = (medido.ns[i]?.length ?? 0) > 0;
      return plan.espera === 'ninguna' && plan.usar && hay && vistos !== undefined ? [{ plan, vistos }] : [];
    });
    expect(sinEsperar.length).toBeGreaterThan(4);
    for (const { plan, vistos } of sinEsperar) {
      const { usos } = ejecutar(empezar(plan, MEDIDAS), MEDIDAS);
      expect(usos.filter(({ aTiempo }) => !aTiempo)).toHaveLength(vistos);
    }
  });
});
