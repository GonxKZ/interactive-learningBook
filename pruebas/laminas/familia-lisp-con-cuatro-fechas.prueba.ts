/**
 * Las fichas de `lam-familia-lisp-con-cuatro-fechas` son las fechas que da la lámina, y están en su año. En los casos, lo
 * que contesta un Lisp no cambia de un paso a otro sin que se diga, y el orden que sale con cada clase de fecha es el que
 * tienen sus fichas.
 */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-familia-lisp-con-cuatro-fechas/lamina.ts';
import {
  estadoDelPaso,
  montaje,
  REPOSO,
} from '#contenido/laminas/lam-familia-lisp-con-cuatro-fechas/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-familia-lisp-con-cuatro-fechas/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const { solidos } = montaje(REPOSO);
/** Lo que lleva escrito, esté impreso en una caja o en un recorte de papel. */
const escritoEn = (uno: Solido): string =>
  ((uno.forma === 'hoja' ? uno.hoja.impresos : uno.impresos) ?? []).map(({ texto }) => texto).join(' ');
const ANO = /\b19\d\d\b/gu;
/** Los años que se nombran en la ficha de una pieza. */
const anosDe = (id: string): readonly number[] =>
  (lamina.piezas.find((pieza) => pieza.id === id)?.cifras ?? []).flatMap(({ valor }) =>
    (valor.match(ANO) ?? []).map(Number),
  );

/** Cuánto mide un año sobre la hoja, y dónde cae el 1955. */
const rayaDe = (ano: number): number =>
  solidos.find(({ id }) => id === `raya-${String(ano)}`)?.en[0] ?? Number.NaN;
const PASO = (rayaDe(1990) - rayaDe(1955)) / 35;
const anoEn = (x: number): number => 1955 + (x - rayaDe(1955)) / PASO;
/** De qué año a qué año va una tira o lo que dura algo. */
const extremos = (empieza: string): readonly (readonly [number, number])[] =>
  solidos.flatMap((uno) =>
    uno.forma === 'caja' && uno.id.startsWith(empieza)
      ? [[anoEn(uno.en[0] - uno.mide[0] / 2), anoEn(uno.en[0] + uno.mide[0] / 2)] as const]
      : [],
  );

const LOS_SEIS = ['lisp', 'maclisp', 'interlisp', 'maquinas-lisp', 'scheme', 'common-lisp'] as const;
describe.each(LOS_SEIS)('%s', (id) => {
  const fichas = solidos.filter((uno) => uno.id.startsWith(`fecha-${id}-`));
  const conNumero = fichas
    .map((uno) => ({ pone: escritoEn(uno), ano: anoEn(uno.en[0]) }))
    .filter(({ pone }) => /^\d\d$/u.test(pone));
  const dura = extremos(`dura-${id}-`);

  it('no lleva ninguna ficha con un año que no esté en su lista', () => {
    expect(conNumero.length).toBeGreaterThan(0);
    for (const { pone } of conNumero) expect(anosDe(id)).toContain(1900 + Number(pone));
  });

  it('cada año de su lista está en una ficha, o es donde empieza o acaba algo', () => {
    const bordes = [...extremos(`tira-${id}`), ...dura].flat();
    const sinDibujar = anosDe(id).filter(
      (ano) =>
        !conNumero.some(({ pone }) => 1900 + Number(pone) === ano) &&
        !bordes.some((borde) => borde > ano - 0.5 && borde < ano + 1),
    );
    expect(sinDibujar).toEqual([]);
  });

  it('cada ficha está a menos de un año de la suya, o encima de lo que dura', () => {
    for (const { pone, ano } of conNumero) {
      const suyo = 1900 + Number(pone);
      const encima = dura.some(
        ([desde, hasta]) => Math.floor(desde + 0.05) === suyo && ano >= desde && ano <= hasta,
      );
      expect(encima || (ano > suyo - 1 && ano < suyo + 2), `${pone} en ${ano.toFixed(1)}`).toBe(true);
    }
  });
});

const estadosDe = (id: string): readonly Estado[] => {
  const pasos = lamina.recorridos.find((uno) => uno.id === id)?.pasos ?? [];
  return pasos.map((_, i) => estadoDelPaso(id, i));
};

describe('el orden por una sola fecha', () => {
  it.each(['pensado', 'hecho', 'escrito', 'usado'] as const)(
    'con «%s», el que tienen sus fichas',
    (clase) => {
      const estado = estadosDe('una-sola-fecha').find(({ fechas }) => fechas === clase);
      const suya = new Map(
        montaje(estado ?? REPOSO).solidos.flatMap((uno) => {
          const [, cual] = /^fecha-(?<cual>.+)-(?:pensado|hecho|escrito|usado)$/u.exec(uno.id) ?? [];
          return cual === undefined ? [] : [[cual, uno.en[0]] as const];
        }),
      );
      const orden = estado?.orden ?? [];
      expect(orden.map(([cual]) => cual).toSorted()).toEqual([...LOS_SEIS].toSorted());
      const puestos = orden.filter(([, puesto]) => puesto.endsWith('.º'));
      // Quien no tiene esa ficha no tiene puesto, y al revés. Los que lo tienen van delante.
      expect(puestos.map(([cual]) => cual).toSorted()).toEqual([...suya.keys()].toSorted());
      expect(orden.slice(0, puestos.length)).toEqual(puestos);
      for (const [cual, puesto] of puestos) {
        const mia = Math.floor(anoEn(suya.get(cual) ?? Number.NaN));
        const antes = [...suya.values()].filter((x) => Math.floor(anoEn(x)) < mia).length;
        // Dos del mismo año empatan, salvo que se sepa el mes.
        const empatan = [...suya.values()].filter((x) => Math.floor(anoEn(x)) === mia).length;
        expect(Number.parseInt(puesto, 10)).toBeGreaterThan(antes);
        expect(Number.parseInt(puesto, 10)).toBeLessThanOrEqual(antes + empatan);
      }
    },
  );
});

it('cada ficha que se queda sola lleva su año, menos la de usar MacLisp, que no lo tiene', () => {
  const sinAno = estadosDe('una-sola-fecha').flatMap((estado) =>
    montaje(estado).solidos.flatMap((uno) =>
      uno.id.startsWith('fecha-') && escritoEn(uno) === '' ? uno.id : [],
    ),
  );
  expect(sinAno).toEqual(['fecha-maclisp-usado']);
});

it('en cada pregunta, lo que ya ha contestado un Lisp se queda, y si cambia es él quien habla', () => {
  for (const id of ['un-dato-de-menos', 'de-quien-es-la-x', 'recorrer-una-lista', 'una-errata']) {
    const estados = estadosDe(id);
    estados.slice(1).forEach((estado, i) => {
      for (const [cual, antes] of Object.entries(estados[i]?.contesta ?? {})) {
        const ahora = Object.entries(estado.contesta ?? {}).find(([otro]) => otro === cual)?.[1];
        if (estado.habla !== cual) expect(ahora, `${id} ${String(i + 2)} ${cual}`).toEqual(antes);
      }
    });
  }
});
