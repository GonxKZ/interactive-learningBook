/** Que lo que se levanta del papel sea lo que cuenta la lámina: sus piezas, sus pasos y las letras del protocolo. */
import { describe, expect, test } from 'vitest';
import lamina from '#contenido/laminas/lam-protocolo-mesi/lamina.ts';
import {
  BYTES,
  CONJUNTOS,
  HISTORIAS,
  INICIAL,
  SITIOS_DE_LA_COLA,
  VIAS,
  momento,
  montaje,
} from '#contenido/laminas/lam-protocolo-mesi/montaje.ts';
import type { Estado, Recorrido } from '#contenido/laminas/lam-protocolo-mesi/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { empezar, interpretar } from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import type { Acceso } from '#dominio/instrumentos/ins-protocolo-de-coherencia/protocolo.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = ['dos-contadores', 'leer-y-escribir-a-solas', 'leer-los-dos'] as const;
const estados: readonly Estado[] = [
  INICIAL,
  ...RECORRIDOS.flatMap((recorrido) => HISTORIAS[recorrido].map((_, paso) => ({ recorrido, paso }))),
];

test('la lámina no deja cabos sueltos', () => {
  expect(defectosDeAnatomia(lamina)).toEqual([]);
});

describe('los pasos', () => {
  test('hay un suceso por cada paso de cada recorrido', () => {
    expect(RECORRIDOS.map((id) => [id, HISTORIAS[id].length])).toEqual(
      lamina.recorridos.map(({ id, pasos }) => [id, pasos.length]),
    );
  });

  const suma = (nucleo: 0 | 1): Acceso => ({ nucleo, clase: 'escribe', variable: nucleo });
  const lee = (nucleo: 0 | 1): Acceso => ({ nucleo, clase: 'lee', variable: nucleo });

  /** Las letras que da el motor del instrumento con los mismos accesos, que no sabe nada de láminas. */
  test.each<[Recorrido, number, readonly Acceso[]]>([
    ['dos-contadores', 0, [suma(0)]],
    ['dos-contadores', 5, [suma(0), suma(1)]],
    ['leer-y-escribir-a-solas', 0, []],
    ['leer-y-escribir-a-solas', 4, [lee(0)]],
    ['leer-y-escribir-a-solas', 5, [lee(0), suma(0)]],
    ['leer-los-dos', 0, [lee(0)]],
    ['leer-los-dos', 2, [lee(0), lee(1)]],
    ['leer-los-dos', 6, [lee(0), lee(1), suma(0)]],
  ])('%s, paso %i: las letras son las del protocolo MESI', (recorrido, paso, accesos) => {
    const variables = [
      { nombre: 'a', byte: 0 },
      { nombre: 'b', byte: 8 },
    ];
    const { sistema } = interpretar(empezar('mesi', 2, variables), accesos);
    expect(sistema.lineas[0]?.copias.map(({ estado }) => estado)).toEqual(
      momento({ recorrido, paso }).letras,
    );
  });

  test('nunca hay dos dueños, ni un dueño con otra copia que valga', () => {
    for (const estado of estados) {
      const [una, otra] = momento(estado).letras;
      if (una === 'M' || una === 'E') expect(otra).toBe('I');
      if (otra === 'M' || otra === 'E') expect(una).toBe('I');
    }
  });

  test('la línea viaja a quien la había pedido', () => {
    for (const recorrido of RECORRIDOS)
      for (const paso of HISTORIAS[recorrido].keys()) {
        const { viaja } = momento({ recorrido, paso });
        if (viaja === null) continue;
        expect(momento({ recorrido, paso: paso - 1 }).pide?.quien).toBe(viaja.a);
        expect(viaja.de).not.toBe(viaja.a);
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

  const solido = (id: string, estado: Estado = INICIAL): Solido | undefined =>
    montaje(estado).solidos.find((uno) => uno.id === id);

  test('las cantidades son las de Zen 4', () => {
    expect([SITIOS_DE_LA_COLA, CONJUNTOS * VIAS, BYTES]).toEqual([64, 512, 64]);
    expect(solido('nucleo-0-ranuras')?.copias?.cuantas).toEqual([64, 1, 1]);
    expect([0, 1].map((banda) => solido(`nucleo-1-lineas-${banda}`)?.copias?.cuantas)).toEqual([
      [64, 1, 4],
      [64, 1, 4],
    ]);
    expect(solido('l3-etiquetas')?.copias?.cuantas).toEqual([8, 1, 1]);
    expect(solido('en-camino')?.copias?.cuantas).toEqual([64, 1, 1]);
  });

  // A partir de 256 copias, el motor pinta una superficie y solo da volumen a un trozo: se ve la costura.
  test('ninguna retícula es tan grande que el motor la dibuje a medias', () => {
    const copias = montaje(INICIAL).solidos.map((uno) =>
      (uno.copias?.cuantas ?? [1]).reduce((total, cuantas) => total * cuantas, 1),
    );
    expect(Math.max(...copias)).toBeLessThanOrEqual(256);
  });

  test('los campos de la línea guardan la proporción de sus bytes', () => {
    const ancho = (campo: string): number => {
      const caja = solido(`linea-0-${campo}`);
      return caja?.forma === 'caja' ? caja.mide[0] + 0.1 : NaN;
    };
    expect(ancho('b')).toBeCloseTo(ancho('a'));
    expect(ancho('resto')).toBeCloseTo(6 * ancho('a'));
  });

  test('en la cola brillan las escrituras que esperan', () => {
    const encendidas = (paso: number): number | undefined =>
      solido('nucleo-1-esperan', { recorrido: 'dos-contadores', paso })?.copias?.luces?.filter(
        (luz) => luz > 0,
      ).length;
    expect([0, 1, 4, 5].map(encendidas)).toEqual([0, 30, 30, 0]);
  });

  /** Lo que ocupa una caja, contando sus copias. */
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
  const EJES = [0, 1, 2] as const;
  const seCortan = (una: Extract<Solido, { mide: V3 }>, otra: Extract<Solido, { mide: V3 }>): boolean => {
    const [[a0, a1], [b0, b1]] = [bulto(una), bulto(otra)];
    return EJES.every((eje) => a0[eje] < b1[eje] - 1e-9 && b0[eje] < a1[eje] - 1e-9);
  };
  /** Las escrituras están entre las ranuras de su cola: sus filas se cruzan, y ninguna pisa a otra. */
  const entreRanuras = (id: string): boolean => /ranuras|esperan/.test(id);

  test('cabe entera en el marco con cualquier paso, también al levantarse', () => {
    for (const estado of estados) {
      const { pose, solidos } = montaje(estado);
      // Al levantarse del papel, el motor se acerca un 5 %.
      for (const distancia of [pose.distancia, pose.distancia * 0.95]) {
        const camara = camaraDe({ ...pose, distancia }, { ancho: 4, alto: 3 });
        const fuera = solidos.flatMap((uno) => {
          if (uno.forma !== 'caja' || uno.giro !== undefined) return [];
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

  test('una copia inválida se distingue de una buena sin leer la letra', () => {
    const material = (nucleo: 0 | 1, estado: Estado) => solido(`linea-${nucleo}-a`, estado)?.material;
    const alAcabar: Estado = { recorrido: 'dos-contadores', paso: 5 };
    expect(momento(alAcabar).letras).toEqual(['I', 'M']);
    expect([material(0, alAcabar), material(1, alAcabar)]).toEqual(['carton', 'papel']);
  });

  test('ninguna caja se mete dentro de otra', () => {
    for (const estado of estados) {
      const cajas = montaje(estado).solidos.flatMap((uno) => (uno.forma === 'caja' ? [uno] : []));
      const choques = cajas.flatMap((una, i) =>
        cajas
          .slice(i + 1)
          .filter((otra) => !(entreRanuras(una.id) && entreRanuras(otra.id)) && seCortan(una, otra))
          .map((otra) => `${una.id} y ${otra.id}`),
      );
      expect(choques).toEqual([]);
    }
  });
});
