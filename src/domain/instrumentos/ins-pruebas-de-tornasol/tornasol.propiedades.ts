import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { BARRERAS, MODELOS, colocables, filas, permite, resultadoDe, resultados } from './tornasol.ts';
import type { Acceso, Barrera, Direccion, Hilo, IdAcceso, Leido, Modelo, Prueba, Valor } from './tornasol.ts';

const barrera: fc.Arbitrary<Barrera | null> = fc.constantFrom(null, ...BARRERAS);
const clase = fc.record({ escribe: fc.boolean(), en: fc.constantFrom<Direccion>('x', 'y') });
/** Dos o tres hilos de uno a tres accesos, seis en total como mucho, para poder probar todas las filas. */
const prueba: fc.Arbitrary<Prueba> = fc
  .array(fc.record({ accesos: fc.array(clase, { minLength: 1, maxLength: 3 }), barrera }), {
    minLength: 2,
    maxLength: 3,
  })
  .filter((hilos) => hilos.reduce((suma, { accesos }) => suma + accesos.length, 0) <= 6)
  .map((hilos) => {
    let lecturas = 0;
    return {
      hilos: hilos.map(({ accesos, barrera: entre }): Hilo => ({
        barrera: entre,
        accesos: accesos.map(({ escribe, en }): Acceso => {
          if (escribe) return { clase: 'escribe', en };
          lecturas += 1;
          return { clase: 'lee', en, registro: `r${String(lecturas)}` };
        }),
      })),
      busca: {},
    };
  });
const modelo = fc.constantFrom<Modelo>(...MODELOS);

const claves = (leidos: readonly Leido[]): readonly string[] =>
  [...new Set(leidos.map((leido) => JSON.stringify(Object.entries(leido).toSorted())))].toSorted();
const delModelo = (una: Prueba, cual: Modelo): readonly string[] =>
  claves(resultados(una, cual).map(({ leido }) => leido));

interface Maquina {
  readonly memoria: Readonly<Record<Direccion, Valor>>;
  readonly buferes: readonly (readonly Direccion[])[];
  readonly hechos: readonly number[];
  readonly leido: Leido;
}

/**
 * Una máquina con un búfer de almacenamiento por hilo, que se vacía por orden. Es la otra manera de describir TSO, la
 * de las piezas, y no comparte nada con el motor. Con sitio para cero escrituras es consistencia secuencial.
 */
function* pasos(una: Prueba, conBufer: boolean, ahora: Maquina): Generator<Maquina> {
  for (const [h, { accesos, barrera: entre }] of una.hilos.entries()) {
    const bufer = ahora.buferes[h] ?? [];
    const sin = (cambio: Partial<Maquina>): Maquina => ({ ...ahora, ...cambio });
    const cambiar = <T>(lista: readonly T[], valor: T): readonly T[] => lista.with(h, valor);

    const [primera, ...resto] = bufer;
    if (primera !== undefined)
      yield sin({ memoria: { ...ahora.memoria, [primera]: 1 }, buferes: cambiar(ahora.buferes, resto) });

    const lugar = ahora.hechos[h] ?? 0;
    const acceso = accesos[lugar];
    if (acceso === undefined) continue;
    if (lugar === 1 && entre === 'completa' && bufer.length > 0) continue;
    const hechos = cambiar(ahora.hechos, lugar + 1);
    if (acceso.clase === 'lee') {
      const valor = bufer.includes(acceso.en) ? 1 : ahora.memoria[acceso.en];
      yield sin({ hechos, leido: { ...ahora.leido, [acceso.registro]: valor } });
    } else if (conBufer) {
      yield sin({ hechos, buferes: cambiar(ahora.buferes, [...bufer, acceso.en]) });
    } else {
      yield sin({ hechos, memoria: { ...ahora.memoria, [acceso.en]: 1 } });
    }
  }
}

function deLaMaquina(una: Prueba, conBufer: boolean): readonly string[] {
  const inicio: Maquina = {
    memoria: { x: 0, y: 0 },
    buferes: una.hilos.map(() => []),
    hechos: una.hilos.map(() => 0),
    leido: {},
  };
  const vistas = new Set<string>();
  const finales: Leido[] = [];
  const pendientes = [inicio];
  for (let estado = pendientes.pop(); estado !== undefined; estado = pendientes.pop()) {
    const clave = JSON.stringify([estado, Object.entries(estado.leido).toSorted()]);
    if (vistas.has(clave)) continue;
    vistas.add(clave);
    const despues = [...pasos(una, conBufer, estado)];
    if (despues.length === 0) finales.push(estado.leido);
    pendientes.push(...despues);
  }
  return claves(finales);
}

describe('las reglas y las máquinas dan lo mismo', () => {
  test.prop([prueba])('TSO es una máquina con búferes que se vacían por orden', (una) => {
    expect(delModelo(una, 'tso')).toEqual(deLaMaquina(una, true));
  });

  test.prop([prueba])('consistencia secuencial es la misma máquina sin búferes', (una) => {
    expect(delModelo(una, 'sc')).toEqual(deLaMaquina(una, false));
  });
});

describe('los modelos entre sí', () => {
  test.prop([prueba])('cada uno permite todo lo que permite el anterior', (una) => {
    const [sc, tso, debil] = MODELOS.map((cual) => delModelo(una, cual));
    expect(tso).toEqual(expect.arrayContaining([...(sc ?? [])]));
    expect(debil).toEqual(expect.arrayContaining([...(tso ?? [])]));
  });

  test.prop([prueba, modelo])('quitar las barreras no quita ningún resultado', (una, cual) => {
    const sueltos = { ...una, hilos: una.hilos.map((uno) => ({ ...uno, barrera: null })) };
    expect(delModelo(sueltos, cual)).toEqual(expect.arrayContaining([...delModelo(una, cual)]));
  });

  test.prop([prueba])('con un hilo solo no se nota ninguno', ({ hilos }) => {
    const [primero] = hilos;
    const solo = { hilos: primero === undefined ? [] : [primero], busca: {} };
    const [sc, ...otros] = MODELOS.map((cual) => delModelo(solo, cual));
    expect(sc).toHaveLength(1);
    for (const otro of otros) expect(otro).toEqual(sc);
  });
});

describe('lo que se busca', () => {
  test.prop([prueba, modelo])('se encuentra si y solo si está entre los resultados', (una, cual) => {
    const posibles = delModelo(una, cual);
    for (const { leido } of resultados(una, 'debil')) {
      const esta = posibles.includes(claves([leido])[0] ?? '');
      expect(permite({ ...una, busca: leido }, cual)).toBe(esta);
    }
  });
});

describe('lo que el lector va poniendo', () => {
  test.prop([prueba, modelo, fc.infiniteStream(fc.nat())])(
    'eligiendo siempre una de las que se pueden poner se llega a una fila completa de las del modelo',
    (una, cual, eleccion) => {
      const fila: IdAcceso[] = [];
      for (const numero of eleccion) {
        const posibles = colocables(una, cual, fila);
        const elegido = posibles[numero % Math.max(1, posibles.length)];
        if (elegido === undefined) break;
        fila.push(elegido);
      }
      expect(filas(una, cual)).toContainEqual(fila);
      expect(delModelo(una, cual)).toContain(claves([resultadoDe(una, cual, fila)])[0]);
    },
  );
});
