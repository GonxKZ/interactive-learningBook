import { describe, expect, it } from 'vitest';
import lamina from '../../contenido/laminas/lam-donde-vive-cada-servicio/lamina.ts';
import {
  estadoDelPaso,
  MENSAJES,
  montaje,
  REPOSO,
} from '../../contenido/laminas/lam-donde-vive-cada-servicio/montaje.ts';
import type { Estado } from '../../contenido/laminas/lam-donde-vive-cada-servicio/montaje.ts';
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
/** Si lo que está en el centro de una pieza cae encima de otra. */
const encimaDe = (uno: Solido, otro: Solido): boolean =>
  'mide' in otro &&
  Math.abs(uno.en[0] - otro.en[0]) <= otro.mide[0] / 2 &&
  Math.abs(uno.en[2] - otro.en[2]) <= otro.mide[2] / 2;
const inclinada = (estado: Estado, id: string): boolean =>
  (buscar(estado, id).giro ?? [0, 0, 0]).some((grados) => grados !== 0);

describe('el montaje de los tres núcleos', () => {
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
});

describe('dónde vive cada servicio', () => {
  it('los archivos están en el oro en el monolítico, y fuera de él en los otros dos', () => {
    const sobreElOro = (isla: string): boolean =>
      encimaDe(buscar(REPOSO, `tarjeta-${isla}-archivos`), buscar(REPOSO, `oro-${isla}`));
    expect(['mono', 'micro', 'exo'].map(sobreElOro)).toEqual([true, false, false]);
  });

  it('en el exonúcleo van dentro del programa', () => {
    expect(encimaDe(buscar(REPOSO, 'tarjeta-exo-archivos'), buscar(REPOSO, 'tarjeta-exo-programa'))).toBe(
      true,
    );
    expect(encimaDe(buscar(REPOSO, 'tarjeta-micro-archivos'), buscar(REPOSO, 'tarjeta-micro-programa'))).toBe(
      false,
    );
  });

  it('el oro del monolítico es el mayor', () => {
    const [mono, micro, exo] = ['mono', 'micro', 'exo'].map((isla) => {
      const oro = buscar(REPOSO, `oro-${isla}`);
      return 'mide' in oro ? oro.mide[2] : 0;
    });
    expect(mono).toBeGreaterThan(exo ?? 0);
    expect(exo).toBeGreaterThan(micro ?? 0);
  });

  it('un servicio lleva el mismo dibujo en las tres islas', () => {
    const dibujo = (id: string): readonly string[] =>
      montaje(REPOSO)
        .solidos.filter((uno) => uno.id.startsWith(`${id}-carpeta`) || uno.id.startsWith(`${id}-pestana`))
        .map((uno) => `${uno.forma} ${uno.material} ${'mide' in uno ? uno.mide.join() : ''}`);
    expect(dibujo('mono-archivos')).toHaveLength(6);
    expect(dibujo('micro-archivos')).toEqual(dibujo('mono-archivos'));
    expect(dibujo('exo-archivos')).toEqual(dibujo('mono-archivos'));
  });
});

describe('los mensajes del micronúcleo', () => {
  it('cada uno para en el núcleo antes de llegar, y allí deja un sello', () => {
    const { pasos = [] } = lamina.recorridos.find(({ id }) => id === 'leer-en-el-micronucleo') ?? {};
    for (const { id } of MENSAJES) {
      const suyo = pasos.findIndex(({ pieza }) => pieza === id) + 1;
      const donde = [suyo - 1, suyo, suyo + 1].map((paso) => {
        const estado = en('leer-en-el-micronucleo', paso);
        return encimaDe(buscar(estado, `sobre-${id}`), buscar(estado, 'tarjeta-mensajes'));
      });
      expect(donde, id).toEqual([false, true, false]);
    }
  });

  it('al final hay cinco sellos: cuatro mensajes y un aviso', () => {
    const sellos = (estado: Estado): number => {
      const buzon = buscar(estado, 'tarjeta-mensajes');
      const cara = buzon.en[1] + ('mide' in buzon ? buzon.mide[1] : 0);
      return MENSAJES.filter(({ id }) => buscar(estado, `sello-${id}`).en[1] >= cara).length;
    };
    expect(sellos(REPOSO)).toBe(0);
    expect(sellos(en('leer-en-el-micronucleo', 10))).toBe(5);
    expect(MENSAJES.filter(({ de }) => de !== 'disco')).toHaveLength(4);
  });

  it('un hilo no se tiende hasta que se manda su mensaje', () => {
    const largo = (estado: Estado, id: string): number => {
      const hilo = buscar(estado, id);
      return hilo.forma === 'hilo' ? Math.hypot(...hilo.en.map((v, eje) => v - (hilo.hasta[eje] ?? 0))) : 0;
    };
    expect(largo(REPOSO, 'mensaje-1-sale')).toBeLessThan(0.1);
    expect(largo(en('leer-en-el-micronucleo', 2), 'mensaje-1-sale')).toBeGreaterThan(2);
    expect(largo(en('leer-en-el-micronucleo', 2), 'mensaje-2-sale')).toBeLessThan(0.1);
  });
});

it('el bloque que se lee es del programa que lo pide, y acaba encima de quien lo espera', () => {
  const [primera, ultima] = [en('leer-en-el-exonucleo', 1), en('leer-en-el-exonucleo', 6)];
  expect(buscar(primera, 'exo-bloque-1').material).toBe(buscar(primera, 'dueno-1').material);
  expect(encimaDe(buscar(ultima, 'exo-bloque-1'), buscar(ultima, 'tarjeta-exo-archivos'))).toBe(true);
  for (const [isla, recorrido, paso] of [
    ['mono', 'leer-en-el-monolitico', 5],
    ['micro', 'leer-en-el-micronucleo', 10],
  ] as const) {
    const estado = en(recorrido, paso);
    expect(encimaDe(buscar(estado, `${isla}-bloque-1`), buscar(estado, `tarjeta-${isla}-programa`))).toBe(
      true,
    );
  }
});

describe('un error en el código de los archivos', () => {
  const averia = (paso: number): Estado => en('se-estrella-el-de-los-archivos', paso);
  it('en el monolítico mancha la memoria de al lado y tira el núcleo entero', () => {
    expect(encimaDe(buscar(averia(1), 'mancha-mono'), buscar(averia(1), 'tarjeta-mono-memoria'))).toBe(true);
    for (const id of ['mono-archivos', 'mono-memoria', 'mono-red', 'mono-disco'])
      expect(inclinada(averia(2), `tarjeta-${id}`), id).toBe(true);
    expect(buscar(averia(2), 'parado').impresos?.[0]?.texto).toBe('parado');
  });

  it('en el micronúcleo solo cae él, y hay otro en su sitio', () => {
    for (const id of ['micro-programa', 'micro-paginador', 'micro-disco'])
      expect(inclinada(averia(4), `tarjeta-${id}`), id).toBe(false);
    expect(inclinada(averia(3), 'tarjeta-micro-archivos')).toBe(true);
    const sitio = buscar(REPOSO, 'tarjeta-micro-archivos').en;
    expect(buscar(averia(4), 'tarjeta-micro-archivos').en).not.toEqual(sitio);
    expect(buscar(averia(4), 'tarjeta-micro-archivos-nuevo').en).toEqual(sitio);
  });

  it('en el exonúcleo se cierra un programa, y la biblioteca del otro sigue en pie', () => {
    expect(buscar(averia(6), 'cerrado').impresos?.[0]?.texto).toBe('cerrado');
    expect(encimaDe(buscar(averia(6), 'cerrado'), buscar(averia(6), 'tarjeta-exo-programa'))).toBe(true);
    expect(encimaDe(buscar(averia(6), 'cerrado'), buscar(averia(6), 'tarjeta-exo-otro'))).toBe(false);
    expect(buscar(averia(6), 'otro-archivos-carpeta-0').en).toEqual(
      buscar(REPOSO, 'otro-archivos-carpeta-0').en,
    );
  });
});
