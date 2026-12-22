/**
 * Contrastes de `lab11/anillo`, contra lo que dejó escrito `generar.ts` en `resultados.json`:
 *
 * 1. A qué servidor va cada foto, en 3000 repartos con nombres al azar, frente a libmemcached.
 * 2. Cuántas fotos se mueven y cuánto se desequilibra el reparto, frente a lo que se deduce del modelo de
 *    Karger y otros (1997, teorema 4.1) y Stoica y otros (2001, teorema 1): puntos al azar en un círculo.
 * 3. Que la mesa, después de una historia cualquiera, acaba donde diría libmemcached desde cero.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import {
  desviacionDeFotosEsperada,
  desviacionEsperada,
  tramoMasAnchoEsperado,
} from '#dominio/laboratorios/lab11/anillo/escenarios.ts';
import { cargaJusta, dentro, posicionDeFoto } from '#dominio/laboratorios/lab11/anillo/estado.ts';
import type { Cambio } from '#dominio/laboratorios/lab11/anillo/estado.ts';
import { motorDeAnillo } from '#dominio/laboratorios/lab11/anillo/motor.ts';
import { SERVIDORES, circuloDe, sucesor } from '#dominio/laboratorios/lab11/anillo/reparto.ts';
import { CASOS, CASOS_POR_HUELLA, PUNTOS, SEMILLA, casos, huellas, respuestaDelModelo } from './casos.ts';
import { medir, medirCarga } from './estadistica.ts';
import type { Medida } from './estadistica.ts';

const resumen = z.object({ media: z.number(), error: z.number().nonnegative(), desviacion: z.number() });
const esquema = z.object({
  herramienta: z.string(),
  semilla: z.literal(SEMILLA),
  casos: z.literal(CASOS),
  puntosPorServidor: z.literal(PUNTOS),
  casosPorHuella: z.literal(CASOS_POR_HUELLA),
  casosDistintos: z.array(z.number()),
  huellas: z.array(z.string().length(16)).length(CASOS / CASOS_POR_HUELLA),
  medidas: z
    .array(
      z.object({
        servidores: z.number(),
        puntos: z.number(),
        circulos: z.number(),
        parte: resumen,
        mayor: resumen,
        muevenCirculo: resumen,
        muevenResto: resumen,
        deViejoAViejo: z.number(),
      }),
    )
    .min(4),
});

const datos = esquema.parse(
  JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'resultados.json'), 'utf8')),
);

describe(`el reparto frente a ${datos.herramienta}`, () => {
  it('no hubo ninguna diferencia al generar el archivo', () => {
    expect(datos.herramienta).toMatch(/^libmemcached \d/u);
    expect(datos.casosDistintos).toEqual([]);
  });

  const TANDAS = 5;
  const todos = casos();
  for (let tanda = 0; tanda < TANDAS; tanda += 1) {
    const [desde, hasta] = [(tanda * CASOS) / TANDAS, ((tanda + 1) * CASOS) / TANDAS];
    it(`manda cada foto al mismo servidor en los casos ${desde} a ${hasta - 1}`, { timeout: 60_000 }, () => {
      expect(huellas(todos.slice(desde, hasta).map(respuestaDelModelo))).toEqual(
        datos.huellas.slice(desde / CASOS_POR_HUELLA, hasta / CASOS_POR_HUELLA),
      );
    });
  }
});

/** Una media medida cae a más de cuatro errores típicos de la verdadera una vez de cada 16 000. */
const ERRORES = 4;

function comprobar({
  servidores,
  puntos,
  parte,
  mayor,
  muevenCirculo,
  muevenResto,
  deViejoAViejo,
}: Medida): void {
  expect(Math.abs(parte.media - 1)).toBeLessThan(ERRORES * parte.error);
  expect(Math.abs(muevenCirculo.media - 1 / (servidores + 1))).toBeLessThan(ERRORES * muevenCirculo.error);
  expect(Math.abs(muevenResto.media - servidores / (servidores + 1))).toBeLessThan(
    ERRORES * muevenResto.error,
  );
  expect(deViejoAViejo).toBe(0);
  if (puntos === 1) {
    expect(Math.abs(mayor.media - tramoMasAnchoEsperado(servidores))).toBeLessThan(ERRORES * mayor.error);
  }
}

describe('el movimiento y el desequilibrio frente a la teoría', () => {
  it.each(datos.medidas)(
    'con $servidores servidores de $puntos puntos, en $circulos círculos guardados',
    (medida) => {
      comprobar(medida);
      expect(medida.parte.desviacion / desviacionEsperada(medida.servidores, medida.puntos)).toBeCloseTo(
        1,
        1,
      );
    },
  );

  it('y en círculos nuevos medidos ahora', { timeout: 60_000 }, () => {
    comprobar(medir(5, 1, 400, SEMILLA + 10));
    comprobar(medir(8, 20, 200, SEMILLA + 11));
  });

  it('con más puntos por servidor el más cargado se acerca a lo justo', () => {
    const conCinco = datos.medidas.filter(({ servidores }) => servidores === 5);
    const mayores = conCinco.toSorted((a, b) => a.puntos - b.puntos).map(({ mayor }) => mayor.media);
    expect(mayores).toEqual(mayores.toSorted((a, b) => b - a));
    expect(mayores.at(-1)).toBeLessThan(1.15);
  });
});

describe('las fotos que le tocan a cada uno, frente a círculos echados al azar', () => {
  it.each([
    [2, [16, 8, 8, 8]],
    [3, [16, 8, 8, 4]],
    [2, [4, 8, 8]],
    [1, [16, 8, 8, 8]],
  ])('con %i copias y puntos %j', { timeout: 60_000 }, (copias, pesos) => {
    const servidores = pesos.map((puntos, orden) => ({ id: SERVIDORES[orden] ?? 'cadiz', puntos }));
    const [primero = { id: 'cadiz', puntos: 1 }, ...otros] = servidores;
    const estado = motorDeAnillo.iniciar({
      reparto: 'circulo',
      servidores: [primero, ...otros],
      fotos: 200,
      copias,
      saltarRepetidos: true,
      ritmo: 'golpe',
      guion: [],
    });
    const medida = medirCarga(pesos, copias, 200, 300, SEMILLA + copias);
    expect(Math.abs(medida.media - cargaJusta(estado, 'cadiz'))).toBeLessThan(ERRORES * medida.error);
  });

  it('con cien puntos y 200 fotos, lo normal es desviarse un 17 %', { timeout: 60_000 }, () => {
    const { media, desviacion } = medirCarga([100, 100, 100, 100, 100], 1, 200, 400, SEMILLA + 20);
    const esperada = desviacionDeFotosEsperada(5, 100, 200);
    expect(esperada).toBeCloseTo(0.167, 3);
    // La desviación de una desviación medida en 400 círculos es un 3,5 % de ella.
    expect(Math.abs(desviacion / media / esperada - 1)).toBeLessThan(ERRORES * 0.035);
  });
});

describe('la mesa después de una historia cualquiera', () => {
  it('acaba como el círculo hecho desde cero con los que quedan', { timeout: 60_000 }, () => {
    let azar = crearAzar(SEMILLA);
    const entero = (minimo: number, maximo: number): number => {
      const tirada = tirarEntero(azar, minimo, maximo);
      ({ azar } = tirada);
      return tirada.valor;
    };
    for (let historia = 0; historia < 150; historia += 1) {
      let estado = motorDeAnillo.iniciar({
        reparto: 'circulo',
        servidores: [{ id: 'cadiz', puntos: PUNTOS }],
        fotos: 100,
        copias: 1,
        saltarRepetidos: true,
        ritmo: 'golpe',
        guion: [],
      });
      for (let paso = 0; paso < 12; paso += 1) {
        const servidor = SERVIDORES[entero(0, SERVIDORES.length - 1)] ?? 'cadiz';
        const cambio: Cambio =
          entero(0, 2) === 0 ? { tipo: 'retirar', servidor } : { tipo: 'entrar', servidor, puntos: PUNTOS };
        estado = motorDeAnillo.reducir(estado, cambio).estado;
      }
      const circulo = circuloDe(dentro(estado).map(({ id }) => ({ id, colocados: PUNTOS })));
      estado.guarda.forEach(([quien], foto) => {
        expect(quien).toBe(circulo[sucesor(circulo, posicionDeFoto(foto))]?.servidor);
      });
    }
  });
});
