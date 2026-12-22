import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-rueda-del-complemento-a-dos/lamina.ts';
import {
  conSigno,
  en,
  estadoDelPaso,
  hayAcarreo,
  hayDesbordamiento,
  montaje,
  PASOS,
  REPOSO,
  sinSigno,
  sumar,
} from '#contenido/laminas/lam-rueda-del-complemento-a-dos/montaje.ts';
import type { EstadoDeLaRueda } from '#contenido/laminas/lam-rueda-del-complemento-a-dos/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';

const TODOS = Array.from({ length: 16 }, (_, n) => n);
/** Las 256 sumas que hay con cuatro bits. */
const SUMAS = TODOS.flatMap((a) => TODOS.map((b) => ({ a, b, tras: sumar(en(a), b) })));

describe('la rueda', () => {
  it('no deja defectos en los datos de la lámina', () => {
    expect(defectosDeAnatomia(lamina)).toEqual([]);
  });

  it('acierta el resultado y las dos banderas en las 256 sumas de cuatro bits', () => {
    for (const { a, b, tras } of SUMAS) {
      const queda = (a + b) & 0xf;
      expect(sinSigno(tras.avance)).toBe(queda);
      expect(hayAcarreo(tras)).toBe(a + b > 15);
      // La regla del procesador: los dos sumandos tienen el mismo signo y el resultado, el otro.
      expect(hayDesbordamiento(tras)).toBe(((a ^ queda) & (b ^ queda) & 0x8) !== 0);
    }
  });

  it('lee cada patrón de las dos maneras', () => {
    expect(TODOS.map(conSigno)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, -8, -7, -6, -5, -4, -3, -2, -1]);
  });

  it('sigue hacia delante al pasar del 15, y no vuelve al principio', () => {
    expect(sumar(en(15), 1).avance).toBe(16);
  });
});

describe('el montaje de la rueda', () => {
  const luzDe = (estado: EstadoDeLaRueda, id: string) =>
    montaje(estado).solidos.find((uno) => uno.id === id)?.luz;

  it('tiene al menos un sólido de cada pieza y ninguno de otra', () => {
    const montadas = new Set(montaje(en(0)).solidos.flatMap(({ pieza }) => pieza ?? []));
    expect([...montadas].toSorted()).toEqual(lamina.piezas.map(({ id }) => id).toSorted());
  });

  it('conserva los mismos sólidos al sumar y al doblar', () => {
    const nombres = (estado: EstadoDeLaRueda) => montaje(estado).solidos.map(({ id }) => id);
    expect(nombres(sumar(en(15), 1))).toEqual(nombres(en(0)));
    expect(nombres({ ...REPOSO, doblada: true })).toEqual(nombres(REPOSO));
    expect(new Set(nombres(en(0))).size).toBe(nombres(en(0)).length);
  });

  it('enciende la costura del 15 cuando hay acarreo, en las 256 sumas', () => {
    for (const { tras } of SUMAS) expect(luzDe(tras, 'costura-sin-signo')).toBe(hayAcarreo(tras) ? 1 : 0);
  });

  it('enciende la del 7 cuando la aguja pasa por ella, haya desbordamiento o no', () => {
    expect(luzDe(sumar(en(7), 1), 'costura-con-signo')).toBe(1);
    expect(luzDe(sumar(en(5), 13), 'costura-con-signo')).toBe(1);
    expect(luzDe(sumar(en(15), 1), 'costura-con-signo')).toBe(0);
    expect(luzDe(en(7), 'costura-con-signo')).toBe(0);
  });

  const DOBLADA: EstadoDeLaRueda = { ...REPOSO, doblada: true };
  /** Las tres piezas de una marca, de dentro afuera: lo que vale con signo, el patrón y lo que vale sin él. */
  const renglon = (estado: EstadoDeLaRueda, marca: number) => {
    const bits = marca.toString(2).padStart(4, '0');
    return ['vale', 'tira', 'cuenta'].flatMap((nombre) =>
      montaje(estado).solidos.flatMap((uno) =>
        uno.id === `${nombre}-${bits}` && uno.forma === 'caja' ? [uno] : [],
      ),
    );
  };

  it('al doblar, el 0 y el −8 no se mueven y cada negativo cae debajo de su opuesto', () => {
    for (const fija of [0, 8]) expect(renglon(DOBLADA, fija)).toEqual(renglon(REPOSO, fija));
    for (let n = 1; n < 8; n += 1) {
      const [suyo, opuesto] = [renglon(DOBLADA, n), renglon(DOBLADA, 16 - n)];
      expect(opuesto.map(({ en }) => en[0])).toEqual(suyo.map(({ en }) => en[0]));
      for (const [i, { en }] of opuesto.entries()) {
        const baja = en[2] - (suyo[i]?.en[2] ?? Number.NaN);
        expect(baja).toBeGreaterThan(0.6);
        expect(baja).toBeLessThan(0.75);
      }
    }
  });

  it('al doblar, cada patrón sigue en un renglón con sus dos números, juntas las piezas o separadas', () => {
    for (const n of TODOS.filter((marca) => marca % 8 !== 0)) {
      const piezas = renglon(DOBLADA, n);
      expect(piezas.map(({ impresos }) => impresos?.[0]?.texto)).toEqual([
        String(conSigno(n)).replace('-', '−'),
        undefined,
        String(n),
      ]);
      const [conSuSigno, patron, sinSuSigno] = piezas.map(({ en }) => en[0]);
      expect(conSuSigno).toBeLessThan(patron ?? Number.NaN);
      expect(patron).toBeLessThan(sinSuSigno ?? Number.NaN);
      expect(new Set(piezas.map(({ en }) => en[2])).size).toBe(1);
      expect(new Set(piezas.map(({ aparte }) => aparte?.[1])).size).toBe(1);
    }
  });

  it('ni abierta ni doblada se tapan los patrones y sus números', () => {
    for (const estado of [REPOSO, DOBLADA]) {
      const papeles = TODOS.flatMap((marca) => renglon(estado, marca));
      expect(papeles).toHaveLength(48);
      const tapados = papeles.flatMap((uno, i) =>
        papeles
          .slice(i + 1)
          .filter((otro) =>
            ([0, 2] as const).every(
              (eje) => Math.abs(uno.en[eje] - otro.en[eje]) + 0.001 < (uno.mide[eje] + otro.mide[eje]) / 2,
            ),
          )
          .map((otro) => [uno.id, otro.id]),
      );
      expect(tapados).toEqual([]);
    }
  });

  it('al separar las piezas, los renglones suben por encima de los dos aros', () => {
    const { solidos } = montaje(DOBLADA);
    const aros = solidos.flatMap(({ id, aparte }) => (id.startsWith('aro-') ? [aparte?.[1] ?? 0] : []));
    for (const { aparte } of [1, 7, 9, 15].flatMap((marca) => renglon(DOBLADA, marca)))
      expect(aparte?.[1]).toBeGreaterThan(Math.max(...aros));
  });

  it('tiene un estado por cada paso de sus recorridos, y en todos cambia algo', () => {
    expect(Object.keys(PASOS)).toEqual(lamina.recorridos.map(({ id }) => id));
    for (const { id, pasos } of lamina.recorridos) {
      expect([id, PASOS[id]?.length]).toEqual([id, pasos.length]);
      const dibujos = pasos.map((_, paso) => JSON.stringify(montaje(estadoDelPaso(id, paso))));
      expect(new Set(dibujos).size, id).toBeGreaterThan(1);
    }
    expect(() => estadoDelPaso('quince-mas-uno', 7)).toThrow('No hay un paso 8');
    expect(() => estadoDelPaso('otro', 0)).toThrow('«otro»');
  });
});
