/** Lo que se levanta del papel en «Cuatro procesos y los mismos cien megas» tiene los marcos y las cuentas de verdad. */
import { describe, expect, it } from 'vitest';
import lamina, { PROCESOS } from '#contenido/laminas/lam-cuatro-procesos-cien-megas/lamina.ts';
import {
  CUENTAS_DEL_PADRE,
  INICIAL,
  KB_POR_UNIDAD,
  estadoDelPaso,
  montaje,
} from '#contenido/laminas/lam-cuatro-procesos-cien-megas/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-cuatro-procesos-cien-megas/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const ESTADOS: readonly Estado[] = [{ vivos: 4 }, { vivos: 3 }, { vivos: 2 }, { vivos: 1 }];

const solido = (estado: Estado, id: string): Solido => {
  const encontrado = montaje(estado).solidos.find((uno) => uno.id === id);
  if (encontrado === undefined) throw new Error(`Falta el sólido ${id}`);
  return encontrado;
};
const cuantasCopias = ({ copias }: Solido): number =>
  copias === undefined ? 1 : copias.cuantas.reduce((producto, lado) => producto * lado, 1);
const alto = (uno: Solido): number => ('mide' in uno ? uno.mide[1] : 0);

describe.each(ESTADOS)('con $vivos procesos vivos', (estado) => {
  const { solidos } = montaje(estado);

  it('no repite ningún sólido', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  it('solo levanta piezas que la lámina explica', () => {
    const explicadas = new Set(lamina.piezas.map(({ id }) => id));
    expect(solidos.filter(({ pieza }) => pieza === undefined || !explicadas.has(pieza))).toEqual([]);
  });

  it('están los que siguen vivos, y el padre siempre', () => {
    const presentes = PROCESOS.filter(({ id }) => solidos.some(({ pieza }) => pieza === id));
    expect(presentes).toHaveLength(estado.vivos);
    expect(presentes[0]?.id).toBe('padre');
  });

  it('las columnas miden lo que dijo Linux', () => {
    const cuentas = CUENTAS_DEL_PADRE[estado.vivos];
    for (const cual of ['residente', 'proporcional', 'unica', 'grupo'] as const) {
      expect(alto(solido(estado, `columna-${cual}`)) * KB_POR_UNIDAD).toBeCloseTo(cuentas[cual], 3);
    }
  });
});

describe('las cantidades', () => {
  it('con los cuatro vivos están todas las piezas de la lámina', () => {
    const levantadas = new Set(montaje(INICIAL).solidos.map(({ pieza }) => pieza));
    expect([...levantadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  it('la tabla tiene sus 25 600 marcos, contando el que se enseña aparte', () => {
    expect(cuantasCopias(solido(INICIAL, 'marcos'))).toBe(25_600);
    expect(solido(INICIAL, 'marcos').copias?.menos).toBeDefined();
  });

  it('cada proceso tiene 50 tablas y 12 páginas propias', () => {
    for (const { id } of PROCESOS) {
      expect(cuantasCopias(solido(INICIAL, `${id}-tablas`))).toBe(50);
      expect(cuantasCopias(solido(INICIAL, `${id}-propias`))).toBe(12);
    }
  });
});

describe('el recorrido', () => {
  it('va quitando un proceso en cada muerte', () => {
    const pasos = lamina.recorridos.find(({ id }) => id === 'mueren-uno-a-uno')?.pasos ?? [];
    expect(pasos.map((_, paso) => estadoDelPaso('mueren-uno-a-uno', paso).vivos)).toEqual([
      4, 4, 4, 4, 3, 2, 1, 1,
    ]);
  });

  it('en el otro recorrido siguen los cuatro', () => {
    expect(estadoDelPaso('que-cuenta-cada-una', 5)).toEqual(INICIAL);
  });

  it('lo que no cambia es el mismo sólido', () => {
    const [antes, despues] = [montaje({ vivos: 4 }), montaje({ vivos: 3 })];
    const mismo = (id: string): boolean =>
      antes.solidos.find((uno) => uno.id === id) === despues.solidos.find((uno) => uno.id === id);
    expect(['marcos', 'placa', 'padre-ficha', 'hijo-3-tablas'].map(mismo)).toEqual([true, true, true, true]);
    expect(mismo('columna-proporcional')).toBe(false);
  });
});

describe.each(ESTADOS)('al descomponerlo con $vivos procesos', (estado) => {
  it('cada hilo se levanta con las entradas de las que sale y con los marcos a los que llega', () => {
    const vivos = montaje(estado).solidos.filter((uno) => uno.forma === 'hilo');
    const { aparte, turno } = solido(estado, 'marcos');
    expect(aparte).toBeDefined();
    expect(vivos).toHaveLength(estado.vivos);
    for (const hilo of vivos) {
      expect(hilo).toMatchObject({ aparte, turno });
      expect(solido(estado, hilo.id.replace('-hilo', '-tablas'))).toMatchObject({ aparte, turno });
    }
  });
});

describe('en la hoja', () => {
  /** Las esquinas de cada sólido con cuerpo, y la de su última copia. */
  const esquinas = (uno: Solido, despiece: 0 | 1): readonly V3[] => {
    if (!('mide' in uno)) return [];
    const [ancho, alto, fondo] = uno.mide;
    const { cuantas = [1, 1, 1], paso = [0, 0, 0] } = uno.copias ?? {};
    const [ax, ay, az] = uno.aparte ?? [0, 0, 0];
    const [x, y, z] = [uno.en[0] + despiece * ax, uno.en[1] + despiece * ay, uno.en[2] + despiece * az];
    return [0, 1].flatMap((i) =>
      [0, 1].flatMap((j) =>
        [0, 1].map((k): V3 => [
          x + i * (cuantas[0] - 1) * paso[0] + (i - 0.5) * ancho,
          y + j * alto,
          z + k * (cuantas[2] - 1) * paso[2] + (k - 0.5) * fondo,
        ]),
      ),
    );
  };

  it.each(ESTADOS)('cabe entero, montado y descompuesto, con %o', (estado) => {
    const { pose, solidos } = montaje(estado);
    const camara = camaraDe(pose, { ancho: 4, alto: 3 });
    const fuera = solidos.filter((uno) =>
      [...esquinas(uno, 0), ...esquinas(uno, 1)].some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return Math.min(x, y) < 0.03 || Math.max(x, y) > 0.97;
      }),
    );
    expect(fuera.map(({ id }) => id)).toEqual([]);
  });
});
