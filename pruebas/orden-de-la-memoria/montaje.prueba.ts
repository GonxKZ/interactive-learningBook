/** Que lo que se levanta del papel sea lo que cuenta la lámina: las mismas piezas, los mismos pasos y sus valores. */
import fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import lamina from '#contenido/laminas/lam-bufer-de-almacenamiento/lamina.ts';
import {
  CONJUNTOS,
  HISTORIAS,
  INICIAL,
  SITIOS_DEL_BUFER,
  VIAS,
  momento,
  montaje,
} from '#contenido/laminas/lam-bufer-de-almacenamiento/montaje.ts';
import type { Estado, Recorrido } from '#contenido/laminas/lam-bufer-de-almacenamiento/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = ['los-dos-leen-cero', 'uno-detras-de-otro', 'con-barrera', 'leer-lo-propio'] as const;
const estados: readonly Estado[] = [
  INICIAL,
  ...RECORRIDOS.flatMap((recorrido) => HISTORIAS[recorrido].map((_, paso) => ({ recorrido, paso }))),
];
const alAcabar = (recorrido: Recorrido) => momento({ recorrido, paso: HISTORIAS[recorrido].length - 1 });

test('la lámina no deja cabos sueltos', () => {
  expect(defectosDeAnatomia(lamina)).toEqual([]);
});

describe('los pasos', () => {
  test('hay un suceso por cada paso de cada recorrido', () => {
    expect(RECORRIDOS.map((id) => [id, HISTORIAS[id].length])).toEqual(
      lamina.recorridos.map(({ id, pasos }) => [id, pasos.length]),
    );
  });

  test('cada uno acaba con lo que se ha contado', () => {
    expect(alAcabar('los-dos-leen-cero')).toEqual({ escrituras: ['cache', 'cache'], leido: [0, 0] });
    expect(alAcabar('uno-detras-de-otro').leido).toEqual([0, 1]);
    expect(alAcabar('con-barrera').leido).toEqual([1, null]);
    expect(alAcabar('leer-lo-propio')).toEqual({ escrituras: ['bufer', 'programa'], leido: [1, 0] });
  });

  test('en reposo, las dos escrituras esperan en su búfer', () => {
    expect(momento(INICIAL)).toEqual({ escrituras: ['bufer', 'bufer'], leido: [null, null] });
  });

  test('una escritura no vuelve atrás', () => {
    const orden = ['programa', 'bufer', 'cache'];
    for (const recorrido of RECORRIDOS)
      for (const nucleo of [0, 1] as const) {
        const camino = HISTORIAS[recorrido].map((_, paso) =>
          orden.indexOf(momento({ recorrido, paso }).escrituras[nucleo]),
        );
        expect(camino).toEqual(camino.toSorted((a, b) => a - b));
      }
  });
});

describe('los sólidos', () => {
  test('en reposo se ven todas las piezas, y en ningún momento sale una que no exista', () => {
    const piezas = new Set(lamina.piezas.map(({ id }) => id));
    expect(new Set(montaje(INICIAL).solidos.map(({ pieza }) => pieza))).toEqual(piezas);
    for (const estado of estados)
      for (const { pieza } of montaje(estado).solidos) expect(piezas).toContain(pieza);
  });

  test('son siempre los mismos, así que nada aparece de la nada', () => {
    const ids = (estado: Estado): readonly string[] => montaje(estado).solidos.map(({ id }) => id);
    expect(new Set(ids(INICIAL)).size).toBe(ids(INICIAL).length);
    for (const estado of estados) expect(ids(estado)).toEqual(ids(INICIAL));
  });

  test('las cantidades son las de Zen 4', () => {
    const cuantas = (id: string): V3 | undefined =>
      montaje(INICIAL).solidos.find((solido) => solido.id === id)?.copias?.cuantas;
    expect([SITIOS_DEL_BUFER, CONJUNTOS * VIAS]).toEqual([64, 512]);
    expect(cuantas('nucleo-0-ranuras')).toEqual([64, 1, 1]);
    expect([cuantas('nucleo-1-lineas-0'), cuantas('nucleo-1-lineas-1')]).toEqual([
      [64, 1, 4],
      [64, 1, 4],
    ]);
    expect((cuantas('bandera-x')?.[0] ?? 0) + (cuantas('resto-x')?.[0] ?? 0)).toBe(64);
  });

  /** Lo que ocupa una caja sin girar, contando sus copias. */
  function bulto({ en, mide, copias }: Extract<Solido, { mide: V3 }>): readonly [V3, V3] {
    const [x, y, z] = en;
    const [ancho, alto, fondo] = mide;
    const [nx, ny, nz] = copias?.cuantas ?? [1, 1, 1];
    const [px, py, pz] = copias?.paso ?? [0, 0, 0];
    return [
      [x - ancho / 2, y, z - fondo / 2],
      [x + ancho / 2 + (nx - 1) * px, y + alto + (ny - 1) * py, z + fondo / 2 + (nz - 1) * pz],
    ];
  }

  const esquinas = ([[x0, y0, z0], [x1, y1, z1]]: readonly [V3, V3]): readonly V3[] =>
    [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z): V3 => [x, y, z])));

  test('cabe entera en el marco con cualquier paso, también al levantarse', () => {
    for (const estado of estados) {
      const { pose, solidos } = montaje(estado);
      // Al levantarse del papel, el motor se acerca un 5 %.
      for (const distancia of [pose.distancia, pose.distancia * 0.95]) {
        const camara = camaraDe({ ...pose, distancia }, { ancho: 4, alto: 3 });
        const fuera = solidos.flatMap((uno) => {
          if (uno.forma !== 'caja' || (uno.giro?.[0] ?? 0) !== 0) return [];
          const seSale = esquinas(bulto(uno)).some((esquina) => {
            const { x, y } = proyectar(camara, esquina);
            return Math.min(x, y) < 0 || Math.max(x, y) > 1;
          });
          return seSale ? [uno.id] : [];
        });
        expect(fuera).toEqual([]);
      }
    }
  });

  test('ninguna letra clara sobre un dato, que encendido tampoco es oscuro', () => {
    const ilegibles = estados.flatMap((estado) =>
      montaje(estado).solidos.filter(
        ({ material, impresos = [] }) =>
          material === 'dato' && impresos.some(({ tinta }) => tinta === 'claro'),
      ),
    );
    expect(ilegibles).toEqual([]);
  });

  test('ninguna caja se mete dentro de otra', () => {
    fc.assert(
      fc.property(fc.constantFrom(...estados), (estado) => {
        const cajas = montaje(estado).solidos.flatMap((solido) =>
          solido.forma === 'caja' && (solido.giro?.[0] ?? 0) === 0 ? [solido] : [],
        );
        const seCortan = cajas.flatMap((una, i) =>
          cajas.slice(i + 1).flatMap((otra) => {
            const [[a0, a1], [b0, b1]] = [bulto(una), bulto(otra)];
            const cortan = [0, 1, 2].every((eje) => {
              const holgura = 1e-9;
              return (a0[eje] ?? 0) < (b1[eje] ?? 0) - holgura && (b0[eje] ?? 0) < (a1[eje] ?? 0) - holgura;
            });
            return cortan ? [`${una.id} y ${otra.id}`] : [];
          }),
        );
        expect(seCortan).toEqual([]);
      }),
    );
  });

  // A partir de 256 copias, el motor pinta una superficie y solo da volumen a un trozo: se ve la costura.
  test('ninguna retícula es tan grande que el motor la dibuje a medias', () => {
    const copias = montaje(INICIAL).solidos.map((solido) =>
      (solido.copias?.cuantas ?? [1]).reduce((total, cuantas) => total * cuantas, 1),
    );
    expect(Math.max(...copias)).toBeLessThanOrEqual(256);
  });

  describe('la barrera', () => {
    const PUESTA: Estado = { recorrido: 'con-barrera', paso: 2 };
    const caja = (id: string, estado: Estado) =>
      montaje(estado).solidos.flatMap((uno) => (uno.id === id && uno.forma === 'caja' ? [uno] : []));

    test('solo se levanta en su recorrido', () => {
      const giro = (estado: Estado) => caja('barrera-0', estado).map((una) => una.giro?.[0]);
      expect(giro(INICIAL)).toEqual([0]);
      expect(giro(PUESTA)).toEqual([45]);
      expect(giro({ recorrido: 'los-dos-leen-cero', paso: 2 })).toEqual([0]);
    });

    test('levantada, da la cara a quien lee', () => {
      const { altura } = montaje(PUESTA).pose;
      for (const { giro } of caja('barrera-0', PUESTA))
        expect(Math.abs(90 - (giro?.[0] ?? 0) - altura)).toBeLessThan(15);
    });

    test('levantada, no pisa las instrucciones ni tapa la de detrás', () => {
      const { pose } = montaje(PUESTA);
      const camara = camaraDe(pose, { ancho: 4, alto: 3 });
      for (const nucleo of [0, 1]) {
        const [losa] = caja(`barrera-${nucleo}`, PUESTA);
        const [escritura] = caja(`nucleo-${nucleo}-escritura`, PUESTA);
        const [lectura] = caja(`nucleo-${nucleo}-lectura`, PUESTA);
        if (losa === undefined || escritura === undefined || lectura === undefined)
          throw new Error('Falta una de las tres fichas');
        const angulo = ((losa.giro?.[0] ?? 0) * Math.PI) / 180;
        const [semi, grueso] = [losa.mide[2] / 2, losa.mide[1]];
        const [x, y, z] = losa.en;
        const perfil = [-semi, semi].flatMap((largo) =>
          [0, grueso].map((alto): V3 => [
            x,
            y + alto * Math.cos(angulo) - largo * Math.sin(angulo),
            z + alto * Math.sin(angulo) + largo * Math.cos(angulo),
          ]),
        );
        expect(Math.min(...perfil.map((punto) => punto[1]))).toBeCloseTo(escritura.en[1]);
        expect(Math.min(...perfil.map((punto) => punto[2]))).toBeGreaterThan(
          escritura.en[2] + escritura.mide[2] / 2,
        );
        expect(Math.max(...perfil.map((punto) => punto[2]))).toBeLessThan(
          lectura.en[2] - lectura.mide[2] / 2,
        );
        // La letra de la instrucción mide 1 y va en el centro de su ficha.
        const letra: V3 = [x, escritura.en[1] + escritura.mide[1], escritura.en[2] + 0.5];
        const borde = Math.min(...perfil.map((punto) => proyectar(camara, punto).y));
        expect(borde).toBeGreaterThan(proyectar(camara, letra).y);
      }
    });
  });
});
