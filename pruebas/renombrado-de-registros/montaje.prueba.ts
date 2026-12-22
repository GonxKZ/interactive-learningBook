/** Que las dos láminas del capítulo se levanten enteras del papel en todos los pasos de cada recorrido. */
import { describe, expect, test } from 'vitest';
import tomasulo from '#contenido/laminas/lam-maquina-de-tomasulo/lamina.ts';
import { montaje as montajeDeTomasulo } from '#contenido/laminas/lam-maquina-de-tomasulo/montaje.ts';
import tabla from '#contenido/laminas/lam-tabla-de-renombrado/lamina.ts';
import { montaje as montajeDeLaTabla } from '#contenido/laminas/lam-tabla-de-renombrado/montaje.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

interface Vista {
  readonly recorrido: string;
  readonly paso: number | null;
  readonly montaje: Montaje;
}

/** Cada recorrido antes de empezar y en cada uno de sus pasos. */
const vistasDe = <R extends string>(
  { recorridos }: Lamina,
  ids: readonly R[],
  montar: (estado: { readonly recorrido: R; readonly paso: number | null }) => Montaje,
): readonly Vista[] =>
  ids.flatMap((recorrido) => {
    const pasos = recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];
    return [null, ...pasos.keys()].map((paso) => ({ recorrido, paso, montaje: montar({ recorrido, paso }) }));
  });

const DE_LA_TABLA = vistasDe(tabla, ['el-mismo-nombre-dos-veces', 'poner-a-cero'], montajeDeLaTabla);
const DE_TOMASULO = vistasDe(tomasulo, ['la-suma-adelanta-a-la-division'], montajeDeTomasulo);

const sonDe = (solidos: readonly Solido[], pieza: string): readonly Solido[] =>
  solidos.filter((solido) => solido.pieza === pieza);

/** Las ocho esquinas de lo que ocupa, contando desde la primera copia hasta la última. */
function esquinas(solido: Solido): readonly V3[] {
  if (!('mide' in solido)) return [solido.en];
  const { en, mide, copias } = solido;
  const cuantas: V3 = copias?.cuantas ?? [1, 1, 1];
  const paso: V3 = copias?.paso ?? [0, 0, 0];
  const lado = (eje: 0 | 1 | 2): readonly [number, number] => {
    const desde = en[eje] - (eje === 1 ? 0 : mide[eje] / 2);
    const hasta = en[eje] + (eje === 1 ? mide[eje] : mide[eje] / 2) + (cuantas[eje] - 1) * paso[eje];
    return [desde, hasta];
  };
  return lado(0).flatMap((x) => lado(1).flatMap((y) => lado(2).map((z): V3 => [x, y, z])));
}

test('se miran los trece estados de la tabla y los nueve de la máquina', () => {
  expect([DE_LA_TABLA.length, DE_TOMASULO.length]).toEqual([13, 9]);
});

describe.each([
  { lamina: tabla, vistas: DE_LA_TABLA },
  { lamina: tomasulo, vistas: DE_TOMASULO },
])('$lamina.id', ({ lamina, vistas }) => {
  test.each(vistas)(
    '$recorrido, paso $paso: están todas las piezas, y ninguna que no exista',
    ({ montaje }) => {
      const dibujadas = new Set(montaje.solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
      expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
    },
  );

  test.each(vistas)('$recorrido, paso $paso: ningún sólido repite nombre', ({ montaje }) => {
    const ids = montaje.solidos.map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test.each(vistas)(
    '$recorrido, paso $paso: se ilumina la pieza de la que se habla',
    ({ recorrido, paso, montaje }) => {
      const pieza = lamina.recorridos.find(({ id }) => id === recorrido)?.pasos[paso ?? -1]?.pieza;
      if (pieza === undefined) return;
      expect(sonDe(montaje.solidos, pieza).some(({ luz }) => (luz ?? 0) > 0)).toBe(true);
    },
  );

  test.each(vistas)('$recorrido, paso $paso: nada se sale del encuadre', ({ montaje }) => {
    const camara = camaraDe(montaje.pose, { ancho: 1200, alto: 900 });
    const fuera = montaje.solidos.filter((solido) =>
      esquinas(solido).some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return x < 0 || x > 1 || y < 0 || y > 1;
      }),
    );
    expect(fuera.map(({ id }) => id)).toEqual([]);
  });
});

test.each(DE_LA_TABLA)('el registro viejo tiene su sitio en $recorrido, paso $paso', ({ montaje }) => {
  expect(sonDe(montaje.solidos, 'registro-viejo').map(({ id }) => id)).toContain('espera-del-viejo');
});

test('el sitio del registro viejo no se mete en la tabla ni en el banco', () => {
  for (const { montaje } of DE_LA_TABLA) {
    const lados = (id: string): readonly [number, number] => {
      const xs = montaje.solidos
        .filter((solido) => solido.id === id)
        .flatMap((solido) => esquinas(solido).map(([x]) => x));
      return [Math.min(...xs), Math.max(...xs)];
    };
    expect(lados('tablero')[1]).toBeLessThan(lados('espera-del-viejo')[0]);
    expect(lados('espera-del-viejo')[1]).toBeLessThan(lados('bandeja-del-banco')[0]);
  }
});
