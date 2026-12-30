/**
 * Los viajes contra otra manera de contarlos: la caché del laboratorio 2, con un número por línea y una sola fila
 * donde cabe cualquiera. Y contra el mínimo, que no se puede cruzar.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { crearCache, recorrer as pasarPorLaCache } from '../../lab02/comun/cache.ts';
import type { Acceso, ConfiguracionDeCache } from '../../lab02/comun/cache.ts';
import { productos } from './_pruebas/programas.ts';
import { minimoDeDevueltos, minimoDeTraidos } from './cota.ts';
import { buclesDe, letrasDe, recorrer, vueltasDe } from './programa.ts';
import type { Producto } from './programa.ts';
import { tocarLosDe } from './toques.ts';
import { cuantos, empezar, entero, seguir } from './viajes.ts';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';

const sitios = fc.integer({ min: 3, max: 90 });

const NUMERO = 8;

/** Cada número en su propia línea de ocho bytes. */
function accesosDe(programa: Producto): readonly Acceso[] {
  const accesos: Acceso[] = [];
  recorrer(buclesDe(programa), 0, vueltasDe(programa), (letras) => {
    tocarLosDe(programa, letras, (matriz, fila, columna, uso) => {
      const cual = ['A', 'B', 'C'].indexOf(matriz) * programa.lado ** 2 + fila * programa.lado + columna;
      accesos.push({
        tipo: uso === 'lee' ? 'lectura' : 'modificacion',
        direccion: cual * NUMERO,
        bytes: NUMERO,
      });
    });
  });
  return accesos;
}

const cacheDe = (caben: number): ConfiguracionDeCache => ({
  niveles: [
    {
      nombre: 'La mesa',
      bytes: caben * NUMERO,
      vias: caben,
      bytesPorLinea: NUMERO,
      reemplazo: 'lru',
      escritura: 'diferida',
      reservaEnEscritura: true,
    },
  ],
  semilla: 1,
  clasificar: false,
});

describe('los viajes', () => {
  test.prop([productos.filter(({ lado }) => lado <= 8), sitios], { numRuns: casos(40) })(
    'son los fallos de una caché del mismo tamaño',
    (programa, caben) => {
      const cache = cacheDe(caben);
      const { estado } = pasarPorLaCache(cache, crearCache(cache), accesosDe(programa));
      const [mesa] = entero(programa, [caben]).mesas;
      expect(cuantos(mesa?.viajes.traidos ?? [])).toBe(estado.cuentas.lineasDeMemoria);
      // La caché no vacía lo que se queda dentro al acabar, y la mesa sí.
      expect(cuantos(mesa?.viajes.devueltos ?? [])).toBeGreaterThanOrEqual(
        estado.cuentas.escriturasEnMemoria,
      );
    },
  );

  test.prop([productos, sitios])('nunca bajan del mínimo', (programa, caben) => {
    const [mesa] = entero(programa, [caben]).mesas;
    expect(cuantos(mesa?.viajes.traidos ?? [])).toBeGreaterThanOrEqual(minimoDeTraidos(programa.lado, caben));
    expect(cuantos(mesa?.viajes.devueltos ?? [])).toBeGreaterThanOrEqual(minimoDeDevueltos(programa.lado));
  });

  test.prop([productos, sitios, sitios])(
    'con una mesa grande detrás, la pequeña no nota nada y la grande hace menos',
    (programa, caben, detras) => {
      const [sola] = entero(programa, [caben]).mesas;
      const [pequena, grande] = entero(programa, [caben, detras]).mesas;
      expect(pequena).toEqual(sola);
      const traidos = cuantos(grande?.viajes.traidos ?? []);
      expect(traidos).toBeLessThanOrEqual(cuantos(sola?.viajes.traidos ?? []));
      expect(traidos).toBeGreaterThanOrEqual(minimoDeTraidos(programa.lado, caben + detras));
    },
  );

  test.prop([productos, sitios, fc.array(fc.nat({ max: 1800 }), { maxLength: 4 })])(
    'da igual hacer el programa de una vez o a trozos',
    (programa, caben, paradas) => {
      const total = vueltasDe(programa);
      const trozos = [...paradas].sort((a, b) => a - b).concat(total);
      const aTrozos = trozos.reduce(
        (trabajo, hasta) => seguir(programa, [caben], trabajo, Math.max(hasta, trabajo.hechas)),
        empezar([caben]),
      );
      expect(aTrozos).toEqual(entero(programa, [caben]));
    },
  );
});

describe('el orden de los bucles', () => {
  test.prop([productos])('hace cada cuenta una vez, y todas', (programa) => {
    const hechas = new Set<string>();
    const total = vueltasDe(programa);
    for (let vuelta = 0; vuelta < total; vuelta += 1) {
      const { i, j, k } = letrasDe(buclesDe(programa), vuelta);
      expect(Math.max(i, j, k)).toBeLessThan(programa.lado);
      hechas.add([i, j, k].join());
    }
    expect(total).toBe(programa.lado ** 3);
    expect(hechas.size).toBe(total);
  });
});
