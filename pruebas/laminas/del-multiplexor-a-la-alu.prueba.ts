import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import * as alu from '#contenido/laminas/lam-alu-de-cuatro-bits/montaje.ts';
import laminaAlu from '#contenido/laminas/lam-alu-de-cuatro-bits/lamina.ts';
import * as eleccion from '#contenido/laminas/lam-multiplexor-y-decodificador/montaje.ts';
import laminaEleccion from '#contenido/laminas/lam-multiplexor-y-decodificador/lamina.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { BIBLIOTECA } from '#dominio/circuitos/biblioteca.ts';
import { abrirHastaPuertas, evaluadorDe, ordenar } from '#dominio/circuitos/puertas.ts';
import type { OrdenDePuertas } from '#dominio/circuitos/puertas.ts';
import type { Tablero } from '#dominio/circuitos/red.ts';
import { deEntero } from '#dominio/circuitos/tabla.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';
import { seSalen } from './encuadre.ts';

interface Modulo<Estado> {
  readonly montaje: (estado: Estado) => Montaje;
  readonly REPOSO: Estado;
  readonly PASOS: Readonly<Record<string, readonly Estado[]>>;
  readonly estadoDelPaso: (recorrido: string, paso: number) => Estado;
}

/** Una lámina, con el montaje de reposo y el de cada paso de sus recorridos. */
const preparar = <Estado>(lamina: Lamina, modulo: Modulo<Estado>) => ({
  lamina,
  reposo: modulo.montaje(modulo.REPOSO),
  escritos: Object.entries(modulo.PASOS).map(([recorrido, pasos]) => [recorrido, pasos.length]),
  pasos: lamina.recorridos.map(({ id, pasos }) => ({
    recorrido: id,
    montajes: pasos.map((_, paso) => modulo.montaje(modulo.estadoDelPaso(id, paso))),
  })),
  pedir: (recorrido: string, paso: number) => () => modulo.estadoDelPaso(recorrido, paso),
});

const solido = (montaje: Montaje, id: string): Solido => {
  const hallado = montaje.solidos.find((uno) => uno.id === id);
  if (hallado === undefined) throw new RangeError(`No hay ningún «${id}»`);
  return hallado;
};
const encendidos = (montaje: Montaje | undefined, ids: readonly string[]): readonly boolean[] =>
  montaje === undefined ? [] : ids.map((id) => (solido(montaje, id).luz ?? 0) > 0);

describe.each([preparar(laminaEleccion, eleccion), preparar(laminaAlu, alu)])(
  '$lamina.id',
  ({ lamina, reposo, escritos, pasos, pedir }) => {
    it('no tiene defectos de anatomía', () => {
      expect(defectosDeAnatomia(lamina)).toEqual([]);
    });

    it('dibuja todas sus piezas y ninguna que no exista', () => {
      const dibujadas = new Set(reposo.solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
      expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    });

    it('tiene un estado para cada paso escrito, y ni uno más', () => {
      expect(escritos).toEqual(lamina.recorridos.map(({ id, pasos: textos }) => [id, textos.length]));
    });

    it('si le piden un paso que no existe, lo dice', () => {
      const [recorrido] = lamina.recorridos;
      expect(pedir('otro', 0)).toThrow('«otro»');
      expect(pedir(recorrido?.id ?? '', recorrido?.pasos.length ?? 0)).toThrow('no conoce el paso');
    });

    it('cada paso cambia algo de lo que se ve', () => {
      for (const { recorrido, montajes } of pasos)
        for (const [paso, montaje] of montajes.entries())
          expect(montaje, `${recorrido}, paso ${String(paso + 1)}`).not.toEqual(montajes[paso - 1] ?? reposo);
    });

    it('cabe en la pantalla de un móvil en todos los pasos, armado y descompuesto', () => {
      for (const montaje of [reposo, ...pasos.flatMap(({ montajes }) => montajes)])
        expect([...seSalen(montaje, 0), ...seSalen(montaje, 1)]).toEqual([]);
    });

    it('cada sólido conserva su nombre de un paso a otro, y no hay dos con el mismo', () => {
      const nombres = (montaje: Montaje) => montaje.solidos.map(({ id }) => id);
      expect(new Set(nombres(reposo)).size).toBe(reposo.solidos.length);
      for (const { montajes } of pasos)
        for (const montaje of montajes) expect(nombres(montaje)).toEqual(nombres(reposo));
    });

    it('las medidas son positivas y la luz va de 0 a 1', () => {
      for (const montaje of [reposo, ...pasos.flatMap(({ montajes }) => montajes)])
        for (const uno of montaje.solidos) {
          if ('mide' in uno) expect(Math.min(...uno.mide), uno.id).toBeGreaterThan(0);
          expect(uno.luz ?? 0, uno.id).toBeGreaterThanOrEqual(0);
          expect(uno.luz ?? 0, uno.id).toBeLessThanOrEqual(1);
          expect(uno.en.every(Number.isFinite), uno.id).toBe(true);
        }
    });
  },
);

/** El mismo circuito, hecho con las puertas de la mesa. */
function deLaMesa(tablero: Tablero): ReturnType<typeof evaluadorDe> {
  const orden: OrdenDePuertas | null = ordenar(abrirHastaPuertas(tablero, BIBLIOTECA));
  if (orden === null) throw new RangeError('Este circuito recuerda');
  return evaluadorDe(orden);
}

const bit = fc.constantFrom(0 as const, 1 as const);
const cuatroBits = fc.integer({ min: 0, max: 15 });

describe('lo que se ve es lo que hacen las puertas de la mesa', () => {
  const [laAlu, elMux, elDecodificador] = [
    deLaMesa(BIBLIOTECA['alu-4'].tablero),
    deLaMesa(BIBLIOTECA['mux-2'].tablero),
    deLaMesa(BIBLIOTECA['decodificador-2'].tablero),
  ];

  test.prop([cuatroBits, cuatroBits, fc.integer({ min: 0, max: 3 })])('en la ALU', (a, b, op) => {
    const real = laAlu({ ...deEntero('a', 4, a), ...deEntero('b', 4, b), ...deEntero('op', 2, op) });
    const { columnas, cero, acarreo, desborda } = alu.alu({ a, b, op });
    expect([...columnas.map(({ elige }) => elige), cero, acarreo, desborda]).toEqual(
      ['s0', 's1', 's2', 's3', 'cero', 'acarreo', 'desborda'].map((nodo) => real[nodo]),
    );
  });

  test.prop([bit, bit, bit])('en el multiplexor', (a, b, elige) => {
    expect(eleccion.multiplexor({ a, b, elige }).junta).toBe(elMux({ a, b, elige })['s']);
  });

  test.prop([fc.integer({ min: 0, max: 3 })])('en el decodificador', (numero) => {
    const real = elDecodificador(deEntero('a', 2, numero));
    expect(eleccion.decodificador(numero).salidas).toEqual(
      ['s0', 's1', 's2', 's3'].map((nodo) => real[nodo]),
    );
  });
});

describe('los recorridos', () => {
  const luces = [0, 1, 2, 3].map((n) => `luz-${n}`);

  it('la salida del multiplexor no cambia hasta la última puerta', () => {
    const pasos = eleccion.PASOS['pasa-b']?.map(
      (estado) => encendidos(eleccion.montaje(estado), ['mux-sale'])[0],
    );
    expect(pasos).toEqual([false, false, false, false, true]);
  });

  it('al pasar del 0 al 2 se enciende una salida y después se apaga la otra', () => {
    const [primero, , tercero, ultimo] = eleccion.PASOS['enciende-el-dos']?.map(eleccion.montaje) ?? [];
    expect(encendidos(primero, luces)).toEqual([true, false, false, false]);
    expect(encendidos(tercero, luces)).toEqual([true, false, true, false]);
    expect(encendidos(ultimo, luces)).toEqual([false, false, true, false]);
  });

  it('5 − 3 deja un 2, un acarreo que sobra y ninguna de las otras banderas', () => {
    const montajes = alu.PASOS['cinco-menos-tres']?.map(alu.montaje) ?? [];
    expect(montajes.map((paso) => encendidos(paso, ['acarreo-final'])[0])).toEqual([
      false,
      false,
      true,
      true,
      true,
    ]);
    const final = montajes.at(-1);
    expect(
      encendidos(
        final,
        [3, 2, 1, 0].map((n) => `cifra-${n}-sale`),
      ),
    ).toEqual([false, false, true, false]);
    expect(encendidos(final, ['acarreo-final', 'aviso-de-desbordamiento', 'detector-de-cero'])).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('mientras se pide la Y, los sumadores siguen dando el 9 que nadie mira', () => {
    const final = alu.PASOS['y-de-seis-y-tres']?.map(alu.montaje).at(-1);
    expect(
      encendidos(
        final,
        [3, 2, 1, 0].map((n) => `cifra-${n}-sumador`),
      ),
    ).toEqual([true, false, false, true]);
    expect(
      encendidos(
        final,
        [3, 2, 1, 0].map((n) => `cifra-${n}-sale`),
      ),
    ).toEqual([false, false, true, false]);
  });
});
