/** Lo que tiene que cumplir cualquiera de los cuatro montajes, en cada paso de cada recorrido. */
import { describe, expect, it } from 'vitest';
import * as anatomia from '#contenido/laminas/lam-anatomia-de-una-instruccion/montaje.ts';
import * as banderas from '#contenido/laminas/lam-banderas-y-saltos/montaje.ts';
import * as nucleos from '#contenido/laminas/lam-isa-frente-a-microarquitectura/montaje.ts';
import * as pila from '#contenido/laminas/lam-pila-en-una-llamada/montaje.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const todos = <E>(pasos: Readonly<Record<string, readonly E[]>>, montar: (estado: E) => Montaje) =>
  Object.entries(pasos).flatMap(([recorrido, estados]) =>
    estados.map((estado, paso) => ({ donde: `${recorrido}, paso ${paso + 1}`, ...montar(estado) })),
  );
const MONTAJES = [
  ['anatomia', todos(anatomia.PASOS, anatomia.montaje)],
  ['banderas', todos(banderas.PASOS, banderas.montaje)],
  ['nucleos', todos(nucleos.PASOS, nucleos.montaje)],
  ['pila', todos(pila.PASOS, (estado) => pila.montaje(estado))],
] as const;

/** Lo que ocupa cada sólido que no es un hilo, contando todas sus copias. */
function caja(
  solido: Solido,
): { readonly desde: readonly number[]; readonly hasta: readonly number[] } | null {
  if (!('mide' in solido)) return null;
  const { en, mide, copias } = solido;
  const alLado = (eje: 0 | 1 | 2): number => ((copias?.cuantas[eje] ?? 1) - 1) * (copias?.paso[eje] ?? 0);
  return {
    desde: [en[0] - mide[0] / 2, en[1], en[2] - mide[2] / 2],
    hasta: [en[0] + mide[0] / 2 + alLado(0), en[1] + mide[1] + alLado(1), en[2] + mide[2] / 2 + alLado(2)],
  };
}

describe.each(MONTAJES)('el montaje de %s', (_, montajes) => {
  it('no mete un sólido dentro de otro', () => {
    const mezclados = montajes.flatMap(({ donde, solidos }) => {
      const cajas = solidos.flatMap((solido) => {
        const suya = caja(solido);
        return suya === null ? [] : [{ id: solido.id, ...suya }];
      });
      return cajas.flatMap((una, puesto) =>
        cajas.slice(puesto + 1).flatMap((otra) => {
          const cuanto = [0, 1, 2].map(
            (eje) =>
              Math.min(una.hasta[eje] ?? 0, otra.hasta[eje] ?? 0) -
              Math.max(una.desde[eje] ?? 0, otra.desde[eje] ?? 0),
          );
          return cuanto.every((lado) => lado > 0.005) ? [`${donde}: ${una.id} y ${otra.id}`] : [];
        }),
      );
    });
    expect(mezclados).toEqual([]);
  });

  it('no deja que ninguna letra se salga de su sólido', () => {
    const fuera = montajes.flatMap(({ donde, solidos }) =>
      solidos.flatMap((solido) =>
        ('mide' in solido ? (solido.impresos ?? []) : []).flatMap(({ texto, en, cuerpo, letra }) => {
          const [ancho, , fondo] = 'mide' in solido ? solido.mide : [0, 0, 0];
          // Una letra de código ocupa 0,6 veces su cuerpo, y una de interfaz, algo menos de media.
          const largo = texto.length * cuerpo * (letra === 'codigo' ? 0.6 : 0.52);
          const cabe =
            Math.abs(en[0]) + largo / 2 <= ancho / 2 + 0.01 &&
            Math.abs(en[1]) + cuerpo / 2 <= fondo / 2 + 0.01;
          return cabe ? [] : [`${donde}: «${texto}» en ${solido.id}`];
        }),
      ),
    );
    expect(fuera).toEqual([]);
  });

  it('no imprime dos letreros uno encima de otro', () => {
    const pisados = montajes.flatMap(({ donde, solidos }) =>
      solidos.flatMap(({ id, impresos = [] }) =>
        impresos.flatMap((uno, puesto) =>
          impresos.slice(puesto + 1).flatMap((otro) => {
            const medio = ({ texto, cuerpo }: typeof uno): number => (texto.length * cuerpo * 0.6) / 2;
            const seTocan =
              Math.abs(uno.en[0] - otro.en[0]) < medio(uno) + medio(otro) &&
              Math.abs(uno.en[1] - otro.en[1]) < (uno.cuerpo + otro.cuerpo) / 2;
            return seTocan ? [`${donde}: «${uno.texto}» y «${otro.texto}» en ${id}`] : [];
          }),
        ),
      ),
    );
    expect(pisados).toEqual([]);
  });
});
