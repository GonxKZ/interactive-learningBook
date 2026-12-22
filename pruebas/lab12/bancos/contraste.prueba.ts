/**
 * La mesa de los bancos frente a lo medido en la RTX 4070 Laptop (`contrastar.ts`). No necesita la GPU: lee las
 * medidas guardadas y las compara con las pasadas del modelo.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mesaDeBancos } from '#dominio/laboratorios/lab12/bancos/mesa.ts';
import { pasadasNecesarias } from '#dominio/laboratorios/lab12/comun/bancos.ts';
import { huella, mediana } from '../comun/gpu.ts';
import { casos, huellaDeLosCasos } from './casos.ts';
import { huellaDeLasMezclas, mezclas } from './mezclas.ts';

const repeticiones = z.tuple([z.number()], z.number());

const medido = z
  .object({
    huella: z.string(),
    herramientas: z.object({
      nvcc: z.string(),
      controlador: z.string(),
      gpu: z.string(),
      capacidad: z.string(),
    }),
    alAzar: z.number(),
    huellaDeLosCasos: z.string(),
    ciclos: z.array(repeticiones),
  })
  .parse(JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8')));

const medidoConMezclas = z
  .object({ huella: z.string(), huellaDeLasMezclas: z.string(), ciclos: z.array(repeticiones) })
  .parse(JSON.parse(readFileSync(new URL('./mezcla.json', import.meta.url), 'utf8')));

const curva = z
  .object({
    id: z.string(),
    huella: z.string(),
    series: z.tuple([z.object({ puntos: z.array(z.object({ x: z.number(), repeticiones })) })]),
  })
  .parse(JSON.parse(readFileSync(new URL('./medidas.json', import.meta.url), 'utf8')));

const lista = casos(medido.alAzar);
const medidos = lista.map((caso, posicion) => ({ ...caso, ciclos: mediana(medido.ciclos[posicion] ?? []) }));
const deCuatro = medidos.filter(({ bytes }) => bytes === 4);

/** Con 16 warps que repiten la misma carga: una pasada por ciclo, y nunca menos de 2 ciclos por carga. */
const predicho = (palabras: readonly number[]): number => Math.max(pasadasNecesarias(palabras), 2);

describe('los bancos frente a la RTX 4070', () => {
  it('las medidas son del programa y de los patrones que hay ahora en el repositorio', () => {
    expect(huella(new URL('./bancos.cu', import.meta.url))).toBe(medido.huella);
    expect(curva.huella).toBe(medido.huella);
    expect(huellaDeLosCasos(lista)).toBe(medido.huellaDeLosCasos);
    expect(medido.ciclos).toHaveLength(lista.length);
    expect(medido.herramientas.capacidad).toBe('8.9');
  });

  it('con 16 warps iguales, cada carga de 4 bytes tarda tantos ciclos como pasadas dice el modelo, con un mínimo de 2', () => {
    const desacuerdos = deCuatro
      .filter(({ elementos, ciclos }) => Math.abs(ciclos - predicho(elementos)) > 0.25)
      .map(({ grupo, elementos, ciclos }) => ({ grupo, elementos, ciclos, modelo: predicho(elementos) }));
    expect(desacuerdos).toEqual([]);
    expect(deCuatro.length).toBeGreaterThan(3000);
  });

  it('la medida separa de verdad unos patrones de otros: va de 2 a 32 ciclos', () => {
    const ciclos = deCuatro.map(({ ciclos: suyos }) => Math.round(suyos));
    expect(Math.min(...ciclos)).toBe(2);
    expect(Math.max(...ciclos)).toBe(32);
    expect(new Set(ciclos).size).toBeGreaterThan(10);
  });

  it('la ficha cuenta cuántos patrones se han medido, sin contar los repetidos', () => {
    const distintos = new Set(deCuatro.map(({ elementos }) => elementos.join(' ')));
    expect(mesaDeBancos.ficha.representa.join(' ')).toContain(`los ${distintos.size} patrones distintos`);
  });

  it('con 8 y 16 bytes por carril, la carga sin conflictos tarda 2 y 4 ciclos, como dice la ficha', () => {
    const sinConflictos = (bytes: number) =>
      medidos.find((caso) => caso.bytes === bytes && caso.elementos[1] === 1)?.ciclos ?? 0;
    expect(Math.round(sinConflictos(8))).toBe(2);
    expect(Math.round(sinConflictos(16))).toBe(4);
    expect(mesaDeBancos.ficha.omite.join(' ')).toContain('tarda 2 y 4 ciclos');
    const todosAlMismo = medidos.find(
      (caso) => caso.bytes === 16 && caso.elementos.every((uno) => uno === 0),
    );
    expect(Math.round(todosAlMismo?.ciclos ?? 0)).toBe(2);
  });

  describe('cargas mezcladas y warps sueltos', () => {
    const lista = mezclas();
    const conCiclos = lista.map((mezcla, posicion) => ({
      ...mezcla,
      pasadas: [pasadasNecesarias(mezcla.una), pasadasNecesarias(mezcla.otra)] as const,
      ciclos: mediana(medidoConMezclas.ciclos[posicion] ?? []),
    }));
    const deModo = (modo: string) => conCiclos.filter((mezcla) => mezcla.modo === modo);

    it('las medidas son del programa y de las mezclas que hay ahora en el repositorio', () => {
      expect(huella(new URL('./mezcla.cu', import.meta.url))).toBe(medidoConMezclas.huella);
      expect(huellaDeLasMezclas(lista)).toBe(medidoConMezclas.huellaDeLasMezclas);
      expect(medidoConMezclas.ciclos).toHaveLength(lista.length);
    });

    it('el hueco de una carga corta lo aprovecha la larga: las pasadas de las dos, y 2 ciclos por carga como poco', () => {
      const lejos = deModo('juntas')
        .map(({ pasadas: [una, otra], ciclos }) => ({
          una,
          otra,
          ciclos,
          modelo: Math.max(una + otra, 2 * 2) / 2,
        }))
        .filter(({ ciclos, modelo }) => Math.abs(ciclos - modelo) > 0.1);
      expect(lejos).toEqual([]);
      const unaYTres = deModo('juntas').find(({ pasadas: [una, otra] }) => una === 1 && otra === 3);
      expect(2 * (unaYTres?.ciclos ?? 0)).toBeCloseTo(4, 1);
    });

    it('un warp solo necesita 2 ciclos por pasada, como dice la ficha', () => {
      for (const { pasadas, ciclos } of deModo('sola')) {
        expect(Math.abs(ciclos - Math.max(2 * pasadas[0], 4))).toBeLessThan(0.6);
      }
      for (const { pasadas, ciclos } of deModo('espera')) {
        expect(Math.abs(ciclos - (27.5 + 2 * pasadas[0]))).toBeLessThan(0.5);
      }
    });
  });

  it('la curva que guarda el libro son los pasos de 1 a 64 de estas mismas medidas', () => {
    expect(curva.id).toBe('memoria-compartida-de-gpu/bancos-por-paso');
    const pasos = medidos.filter(({ grupo, elementos }) => grupo === 'paso' && (elementos[1] ?? 0) > 0);
    expect(curva.series[0].puntos.map(({ x }) => x)).toEqual(Array.from({ length: 64 }, (_, k) => k + 1));
    expect(curva.series[0].puntos.map(({ repeticiones: suyas }) => mediana(suyas))).toEqual(
      pasos.map(({ ciclos }) => ciclos),
    );
  });
});
