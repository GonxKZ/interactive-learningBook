/**
 * La mesa de los accesos frente a lo medido en la RTX 4070 Laptop (`contrastar.ts`). No necesita la GPU: lee lo
 * guardado y lo compara con los sectores del modelo.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mesaDeAccesos } from '#dominio/laboratorios/lab12/accesos/mesa.ts';
import { CICLOS_POR_SECTOR } from '#dominio/laboratorios/lab12/accesos/motor.ts';
import { sectorDe, sectoresDe } from '#dominio/laboratorios/lab12/comun/sectores.ts';
import { huella, mediana } from '../comun/gpu.ts';
import { casos, huellaDeLosCasos } from './casos.ts';
import type { Caso } from './casos.ts';

const repeticiones = z.tuple([z.number()], z.number());

const medido = z
  .object({
    huella: z.string(),
    herramientas: z.object({ capacidad: z.string() }),
    alAzar: z.number(),
    huellaDeLosCasos: z.string(),
    ciclosPorSector: z.object({ mediana: z.number(), tandas: z.array(z.number()) }),
    sectores: z.array(repeticiones),
  })
  .parse(JSON.parse(readFileSync(new URL('./medido.json', import.meta.url), 'utf8')));

const curva = z
  .object({
    id: z.string(),
    huella: z.string(),
    series: z.tuple([z.object({ puntos: z.array(z.object({ x: z.number(), repeticiones })) })]),
  })
  .parse(JSON.parse(readFileSync(new URL('./medidas.json', import.meta.url), 'utf8')));

/**
 * Sectores que viajan por cada warp cuando leen muchos seguidos y la L2 guarda lo que ya ha traído otro:
 * los que añaden los 32 últimos de 64 warps, para que no cuente el principio del vector.
 */
function sectoresPorWarp({ avance, desplazamientos }: Caso): number {
  const vistos = new Set<number>();
  let alaMitad = 0;
  for (let warp = 0; warp < 64; warp += 1) {
    if (warp === 32) alaMitad = vistos.size;
    for (const desplazamiento of desplazamientos) vistos.add(sectorDe(warp * avance + desplazamiento));
  }
  return (vistos.size - alaMitad) / 32;
}

const lista = casos(medido.alAzar);
const medidos = lista.map((caso, posicion) => {
  const modelo = sectoresPorWarp(caso);
  const suyo = mediana(medido.sectores[posicion] ?? []);
  return { ...caso, modelo, medido: suyo, razon: suyo / modelo, separacion: caso.avance / modelo };
});
type Medido = (typeof medidos)[number];

const deGrupo = (...grupos: readonly Caso['grupo'][]) =>
  medidos.filter(({ grupo }) => grupos.includes(grupo));
/** Todas las lecturas de dos sectores o más y hasta 256 bytes de separación. No se quita ninguna. */
const comparadas = deGrupo('paso', 'ancho', 'corrido', 'particulas', 'azar');
const seAparta = ({ razon }: Medido): boolean => Math.abs(razon - 1) > 0.05;
const separada = ({ separacion }: Medido): boolean => separacion > 140 && separacion < 256;
const dePocos = (caso: Medido): boolean => !separada(caso) && caso.modelo <= 6;

const ficha = [...mesaDeAccesos.ficha.representa, ...mesaDeAccesos.ficha.omite].join(' ');

/**
 * Lecturas que se apartan más de un 5 % sin ser de las que la ficha avisa. Las cuatro primeras, casi
 * seguidas en la tanda, salieron entre un 14 y un 19 % más caras; repetidas dos veces aparte, se quedaron
 * a menos de un 5 %, así que algo perturbó ese tramo. Las otras cuatro rozan el límite.
 */
const SIN_EXPLICAR = [1459, 1462, 1463, 1465, 1862, 1869, 1871, 1930].map((cual) => `al azar ${cual}`);

describe('los accesos frente a la RTX 4070', () => {
  it('las medidas son del programa y de las lecturas que hay ahora en el repositorio', () => {
    expect(huella(new URL('./accesos.cu', import.meta.url))).toBe(medido.huella);
    expect(curva.huella).toBe(medido.huella);
    expect(huellaDeLosCasos(lista)).toBe(medido.huellaDeLosCasos);
    expect(medido.sectores).toHaveLength(lista.length);
    expect(medido.herramientas.capacidad).toBe('8.9');
  });

  it('la ficha dice cuántas lecturas tardan lo que sale de contar sectores', () => {
    const cerca = comparadas.filter((caso) => !seAparta(caso));
    expect(ficha).toContain(`De las ${comparadas.length} lecturas medidas`);
    expect(ficha).toContain(`${cerca.length} tardan lo que sale de contar sectores`);
  });

  it('las que se apartan son las que avisa la ficha, y ocho más con su nombre', () => {
    const otras = comparadas.filter((caso) => seAparta(caso) && !separada(caso) && !dePocos(caso));
    expect(otras.map(({ nombre }) => nombre)).toEqual(SIN_EXPLICAR);
    for (const { razon } of otras) expect(razon).toBeLessThan(1.2);
  });

  it('la medida distingue de verdad unas lecturas de otras: de 2 a 32 sectores por warp', () => {
    const distintos = new Set(medidos.map((caso) => Math.round(caso.medido)));
    for (let sectores = 2; sectores <= 32; sectores += 1) expect(distintos).toContain(sectores);
  });

  it('un warp suelto que lee corrido pide un sector más; en un recorrido entero, no viaja', () => {
    for (const caso of deGrupo('corrido')) {
      const corrido = caso.desplazamientos[0] ?? 0;
      expect(sectoresDe(caso.desplazamientos)).toHaveLength(corrido % 32 === 0 ? 4 : 5);
      expect(caso.modelo).toBe(4);
      // Pide cuatro sectores, así que ya tarda algo más de lo que dice el modelo, corrido o no.
      expect(caso.razon, caso.nombre).toBeGreaterThan(1);
      expect(caso.razon, caso.nombre).toBeLessThan(1.055);
    }
    // Es lo que cuenta la escena: el desplazamiento no se nota en el tiempo.
    const tiempos = deGrupo('corrido').map((caso) => caso.medido);
    expect(tiempos).toHaveLength(32);
    expect(Math.max(...tiempos) / Math.min(...tiempos)).toBeLessThan(1.04);
  });

  it('con pocos sectores por warp tarda más, tanto como dice la ficha', () => {
    const conDos = comparadas.filter((caso) => dePocos(caso) && caso.modelo === 2);
    expect(Math.max(...comparadas.filter(dePocos).map(({ razon }) => razon))).toBeCloseTo(1.39, 2);
    expect(Math.max(...conDos.map(({ razon }) => razon))).toBeCloseTo(1.39, 2);
    const [unSector] = deGrupo('un-sector');
    expect(unSector?.razon).toBeGreaterThan(1.4);
    expect(unSector?.razon).toBeLessThan(1.5);
  });

  it('con los sectores separados tarda más, tanto como dice la ficha', () => {
    const separadas = comparadas.filter(separada);
    expect(Math.max(...separadas.map(({ razon }) => razon))).toBeCloseTo(1.31, 2);
    const [cada512, cada1024] = deGrupo('desperdigado').map(({ razon }) => razon);
    expect(cada512).toBeCloseTo(1.6, 1);
    expect(cada1024).toBeGreaterThan(2.8);
    expect(cada1024).toBeLessThan(3);
  });

  it('la escena del paso 64 cuenta lo que se midió', () => {
    const conPaso = (paso: number): number => deGrupo('paso')[paso - 1]?.medido ?? Number.NaN;
    expect(Math.abs(conPaso(64) / conPaso(8) - 1)).toBeLessThan(0.025);
    expect(conPaso(63) / conPaso(8)).toBeCloseTo(1.25, 1);
    for (let paso = 9; paso < 35; paso += 1) expect(conPaso(paso) / conPaso(8)).toBeLessThan(1.02);
    for (let paso = 49; paso < 64; paso += 1) expect(conPaso(paso) / conPaso(8)).toBeGreaterThan(1.1);
  });

  it('un sector ocupa el bus un ciclo de la memoria, más un poco', () => {
    expect(medido.ciclosPorSector.mediana).toBeCloseTo(CICLOS_POR_SECTOR, 2);
    for (const tanda of medido.ciclosPorSector.tandas)
      expect(Math.abs(tanda - CICLOS_POR_SECTOR)).toBeLessThan(0.05);
  });

  it('la curva que guarda el libro son los pasos de 1 a 64 de estas mismas medidas', () => {
    expect(curva.id).toBe('memoria-global-de-gpu/lectura-por-paso');
    expect(curva.series[0].puntos.map(({ x }) => x)).toEqual(Array.from({ length: 64 }, (_, k) => k + 1));
    deGrupo('paso').forEach((caso, posicion) => {
      const porCiclo = mediana(curva.series[0].puntos[posicion]?.repeticiones ?? []);
      expect(porCiclo).toBeCloseTo(128 / (caso.medido * medido.ciclosPorSector.mediana), 0);
    });
  });
});
