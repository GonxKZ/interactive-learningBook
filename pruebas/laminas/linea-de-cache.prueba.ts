import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-linea-de-cache/lamina.ts';
import {
  BYTES_POR_LINEA,
  CONJUNTOS,
  DESPLAZAMIENTO,
  estadoDelPaso,
  INDICE,
  LA_VIA,
  LINEAS_DE_LA_L2,
  microetiquetaDe,
  montaje,
  POR_TANDA,
  REPOSO,
  VIAS,
} from '../../contenido/laminas/lam-linea-de-cache/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-linea-de-cache/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import { letrasQueSeSalen } from './solidos.ts';

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map(({ pieza }, paso) => ({ recorrido: id, paso, pieza })),
);
const TODOS: readonly Estado[] = [
  REPOSO,
  ...PASOS.map(({ recorrido, paso }) => estadoDelPaso(recorrido, paso)),
];
const buscar = (estado: Estado, id: string): Solido => {
  const hallado = montaje(estado).solidos.find((solido) => solido.id === id);
  if (hallado === undefined) throw new Error(`No está ${id}`);
  return hallado;
};
/** Los pasos se cuentan desde 1, como en la lámina. */
const en = (recorrido: string, paso: number): Estado => estadoDelPaso(recorrido, paso - 1);
const cuantas = ({ copias }: Solido): number =>
  (copias?.cuantas ?? [1, 1, 1]).reduce((total, una) => total * una, 1);
const arriba = (solido: Solido): number => solido.en[1] + ('mide' in solido ? solido.mide[1] : 0);
const LAS_VIAS = Array.from({ length: VIAS }, (_, via) => via);

describe('el montaje de la línea de caché', () => {
  it('conserva los mismos sólidos en todos los pasos, para que se muevan y no aparezcan', () => {
    const [reposo, ...otros] = TODOS.map((estado) => montaje(estado).solidos.map(({ id }) => id));
    expect(new Set(reposo).size).toBe(reposo?.length);
    for (const otro of otros) expect(otro).toEqual(reposo);
  });

  it('en cada paso se enciende la pieza de la que se habla', () => {
    for (const { recorrido, paso, pieza } of PASOS) {
      const suyos = montaje(estadoDelPaso(recorrido, paso)).solidos.filter((uno) => uno.pieza === pieza);
      expect(
        suyos.some(({ luz }) => (luz ?? 0) >= 0.8),
        `${recorrido} ${String(paso + 1)}`,
      ).toBe(true);
    }
  });

  it('en cada paso cambia de sitio, de tamaño o de texto algo más que la luz', () => {
    const sinLuz = (estado: Estado): string =>
      JSON.stringify(montaje(estado).solidos.map(({ luz: _, pieza: __, ...resto }) => resto));
    for (const { id, pasos } of lamina.recorridos)
      pasos.slice(1).forEach((_, i) => {
        expect(sinLuz(estadoDelPaso(id, i + 1)), `${id} ${String(i + 2)}`).not.toBe(
          sinLuz(estadoDelPaso(id, i)),
        );
      });
  });

  it('la letra cabe en su papel', () => {
    for (const estado of TODOS) expect(letrasQueSeSalen(montaje(estado).solidos)).toEqual([]);
  });

  it('hasta que se elige el conjunto no asoma nada por encima del tablero', () => {
    const cerrado = en('acierto', 1);
    const cara = arriba(buscar(cerrado, 'tablero'));
    for (const solido of montaje(cerrado).solidos)
      if (/^(?:via|microetiqueta|base-de-la-microetiqueta|datos|antes|despues|byte)-/u.test(solido.id))
        expect(arriba(solido), solido.id).toBeLessThan(cara);
  });
});

describe('los tamaños', () => {
  it('la L1 tiene 512 líneas, 32 KiB, y la L2 16 384, 1 MiB, dibujadas del mismo tamaño', () => {
    const [l1, l2] = [buscar(REPOSO, 'lineas-de-la-l1'), buscar(REPOSO, 'lineas-de-la-l2')];
    expect(cuantas(l1)).toBe(CONJUNTOS * VIAS);
    expect(cuantas(l1) * BYTES_POR_LINEA).toBe(32 * 1024);
    expect(cuantas(l2)).toBe(LINEAS_DE_LA_L2[0] * LINEAS_DE_LA_L2[1]);
    expect(cuantas(l2) * BYTES_POR_LINEA).toBe(1024 * 1024);
    expect('mide' in l1 && 'mide' in l2 ? l1.mide : []).toEqual('mide' in l2 ? l2.mide : [0]);
  });

  it('cada vía tiene 64 bytes, también la que lleva sueltos los ocho que se piden', () => {
    const { solidos } = montaje(REPOSO);
    for (const via of LAS_VIAS) {
      const suyos = solidos.filter(({ id }) => id.endsWith(`-de-la-via-${String(via)}`));
      const sueltos = via === LA_VIA ? solidos.filter(({ id }) => /^byte-\d$/u.test(id)).length : 0;
      expect(suyos.reduce((total, uno) => total + cuantas(uno), 0) + sueltos).toBe(BYTES_POR_LINEA);
    }
  });

  it('los bits de la dirección dan para 64 conjuntos y 64 bytes', () => {
    expect(2 ** INDICE.length).toBe(CONJUNTOS);
    expect(2 ** DESPLAZAMIENTO.length).toBe(BYTES_POR_LINEA);
  });
});

describe('la dirección', () => {
  it('el índice levanta la columna de su conjunto', () => {
    const lineas = buscar(REPOSO, 'lineas-de-la-l1');
    const paso = lineas.copias?.paso[0] ?? 0;
    const columna = buscar(en('acierto', 2), 'columna-elegida');
    expect((columna.en[0] - lineas.en[0]) / paso).toBeCloseTo(Number.parseInt(INDICE, 2));
    expect(arriba(columna)).toBeGreaterThan(arriba(buscar(en('acierto', 1), 'columna-elegida')));
    expect(buscar(REPOSO, 'rotulo-del-conjunto').impresos?.[0]?.texto).toBe(
      `conjunto ${String(Number.parseInt(INDICE, 2))}`,
    );
  });

  it('el desplazamiento dice cuántos bytes quedan delante de los que se piden', () => {
    expect(cuantas(buscar(REPOSO, `antes-de-la-via-${String(LA_VIA)}`))).toBe(
      Number.parseInt(DESPLAZAMIENTO, 2),
    );
  });

  it('en el acierto coincide una sola vía, y en el fallo ninguna hasta que llega la línea', () => {
    const coinciden = (estado: Estado): readonly number[] => {
      const bajas = (id: string): string =>
        [0, 1, 2, 3].map((i) => buscar(estado, `${id}-clavija-${String(i)}`).material).join();
      const buscado = bajas('resumen');
      return LAS_VIAS.filter((via) => bajas(`microetiqueta-${String(via)}`) === buscado);
    };
    expect(coinciden(en('acierto', 3))).toEqual([LA_VIA]);
    for (const paso of [1, 2, 3]) expect(coinciden(en('fallo', paso))).toEqual([]);
    expect(coinciden(en('fallo', 4))).toEqual([LA_VIA]);
    expect(new Set(LAS_VIAS.map((via) => microetiquetaDe(via, en('acierto', 3)))).size).toBe(VIAS);
  });
});

describe('los bytes que se mueven', () => {
  it('los ocho que se piden acaban en el registro, y la línea se queda con el resto', () => {
    const [antes, despues] = [en('acierto', 5), en('acierto', 6)];
    const registro = buscar(despues, 'placa-del-registro');
    for (const i of [0, 1, 2, 3, 4, 5, 6, 7]) {
      const id = `byte-${String(i)}`;
      expect(Math.abs(buscar(antes, id).en[0] - registro.en[0])).toBeGreaterThan(5);
      expect(Math.abs(buscar(despues, id).en[0] - registro.en[0])).toBeLessThan(3.2);
    }
  });

  it('la línea llega en dos tandas de 32 bytes, por un camino de 32 carriles', () => {
    expect(2 * POR_TANDA).toBe(BYTES_POR_LINEA);
    expect(cuantas(buscar(REPOSO, 'camino-de-la-l2'))).toBe(POR_TANDA);
    const enLaVia = (estado: Estado): readonly boolean[] =>
      [1, 2].map((cual) => {
        const tanda = buscar(estado, `tanda-${String(cual)}`);
        expect(cuantas(tanda)).toBe(POR_TANDA);
        return tanda.en[2] === buscar(estado, `via-${String(LA_VIA)}`).en[2];
      });
    expect([1, 2, 3, 4].map((paso) => enLaVia(en('fallo', paso)))).toEqual([
      [false, false],
      [false, false],
      [true, false],
      [true, true],
    ]);
  });
});
