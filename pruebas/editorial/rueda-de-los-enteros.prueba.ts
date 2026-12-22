import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-rueda-del-complemento-a-dos/lamina.ts';
import {
  conSigno,
  en,
  hayAcarreo,
  hayDesbordamiento,
  montaje,
  PASOS,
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
    expect(nombres({ ...en(0), doblada: true })).toEqual(nombres(en(0)));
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

  it('al doblar, cada negativo cae junto a su opuesto y el 0 y el −8 no se mueven', () => {
    const sitio = (doblada: boolean, patron: string) =>
      montaje({ ...en(0), doblada }).solidos.find(({ id }) => id === `tira-${patron}`)?.en;
    expect(sitio(true, '0000')).toEqual(sitio(false, '0000'));
    expect(sitio(true, '1000')).toEqual(sitio(false, '1000'));
    for (let n = 1; n < 8; n += 1) {
      const suyo = sitio(true, n.toString(2).padStart(4, '0'));
      const opuesto = sitio(true, (16 - n).toString(2).padStart(4, '0'));
      expect(opuesto?.[0]).toBeCloseTo(suyo?.[0] ?? Number.NaN);
      expect(Math.abs((opuesto?.[2] ?? 0) - (suyo?.[2] ?? 0))).toBeLessThan(0.8);
    }
  });

  it('al doblar, ni los patrones ni los números con signo se tapan', () => {
    const papeles = montaje({ ...en(0), doblada: true }).solidos.flatMap((solido) =>
      /^(?:tira|vale)-/u.test(solido.id) && solido.forma === 'caja' ? [solido] : [],
    );
    expect(papeles).toHaveLength(32);
    const tapados = papeles.flatMap((uno, i) =>
      papeles
        .slice(i + 1)
        .filter((otro) =>
          [0, 2].every(
            (eje) =>
              Math.abs((uno.en[eje] ?? 0) - (otro.en[eje] ?? 0)) + 0.001 <
              ((uno.mide[eje] ?? 0) + (otro.mide[eje] ?? 0)) / 2,
          ),
        )
        .map((otro) => [uno.id, otro.id]),
    );
    expect(tapados).toEqual([]);
  });

  it('tiene un estado por cada paso de sus recorridos', () => {
    for (const { id, pasos } of lamina.recorridos)
      expect([id, PASOS[id]?.length]).toEqual([id, pasos.length]);
  });
});
