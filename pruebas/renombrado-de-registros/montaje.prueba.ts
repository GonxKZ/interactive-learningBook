/** Que las dos láminas del capítulo se levanten enteras del papel en todos los pasos de cada recorrido. */
import { describe, expect, test } from 'vitest';
import tomasulo from '#contenido/laminas/lam-maquina-de-tomasulo/lamina.ts';
import { montaje as montajeDeTomasulo } from '#contenido/laminas/lam-maquina-de-tomasulo/montaje.ts';
import tabla from '#contenido/laminas/lam-tabla-de-renombrado/lamina.ts';
import { montaje as montajeDeLaTabla } from '#contenido/laminas/lam-tabla-de-renombrado/montaje.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { por, suma } from '#dominio/montaje/algebra.ts';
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

/** Lo que se perdona al comparar dos caras que se tocan: el redondeo. */
const POCO = 1e-6;
/** Un teléfono, la proporción más justa y una pantalla ancha. */
const MARCOS = [
  { ancho: 390, alto: 620 },
  { ancho: 1200, alto: 900 },
  { ancho: 1440, alto: 900 },
];

const sonDe = (solidos: readonly Solido[], pieza: string): readonly Solido[] =>
  solidos.filter((solido) => solido.pieza === pieza);

/** El motor acerca la lámina un 5 % al levantarla del papel. */
const levantada = ({ pose }: Montaje): Montaje['pose'] => ({ ...pose, distancia: pose.distancia * 0.95 });

/** Las ocho esquinas de lo que ocupa, contando desde la primera copia hasta la última. */
function esquinas(solido: Solido, abierta: 0 | 1 = 0): readonly V3[] {
  if (!('mide' in solido)) return [solido.en];
  const { mide, copias, aparte = [0, 0, 0] } = solido;
  const en = suma(solido.en, por(aparte, abierta));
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

  test.each(vistas)(
    '$recorrido, paso $paso: nada se sale del encuadre, ni cerrada ni abierta',
    ({ montaje }) => {
      for (const marco of MARCOS) {
        const camara = camaraDe(levantada(montaje), marco);
        const fuera = montaje.solidos.filter((solido) =>
          [...esquinas(solido), ...esquinas(solido, 1)].some((esquina) => {
            const { x, y } = proyectar(camara, esquina);
            return x < 0 || x > 1 || y < 0 || y > 1;
          }),
        );
        expect(fuera.map(({ id }) => id)).toEqual([]);
      }
    },
  );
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

test('con la tabla abierta, ningún nombre tapa al de la fila de al lado', () => {
  for (const { montaje } of DE_LA_TABLA) {
    const camara = camaraDe(levantada(montaje), { ancho: 1200, alto: 900 });
    const alturas = montaje.solidos
      .filter(({ id }) => id.startsWith('nombre-'))
      .map(({ en, aparte = [0, 0, 0] }) => proyectar(camara, suma(en, aparte)).y);
    const huecos = alturas.slice(1).map((y, fila) => y - (alturas[fila] ?? 0));
    expect(huecos).toHaveLength(15);
    expect(Math.min(...huecos)).toBeGreaterThan(0.75 * Math.max(...huecos));
  }
});

describe('poner a cero', () => {
  const enElPaso = (paso: number): readonly Solido[] =>
    montajeDeLaTabla({ recorrido: 'poner-a-cero', paso }).solidos;
  const chapa = (paso: number, id: string): string | undefined =>
    enElPaso(paso).find((solido) => solido.id === id)?.pieza;

  test('la fila de rax deja P5 y se queda con un cero', () => {
    expect([0, 1, 2].map((paso) => chapa(paso, 'chapa-5'))).toEqual([
      'fila-rax',
      'registro-viejo',
      'registro-viejo',
    ]);
    expect([0, 1, 2].map((paso) => chapa(paso, 'cero'))).toEqual([undefined, 'fila-rax', 'fila-rax']);
  });

  test('de la lista de libres no sale ni entra ninguna', () => {
    for (const paso of [0, 1, 2])
      expect(sonDe(enElPaso(paso), 'libres').map(({ id }) => id)).toEqual([
        'cinta-de-libres',
        'chapa-6',
        'chapa-7',
        'chapa-8',
        'chapa-9',
      ]);
  });
});

describe('lo que pasa por el bus de Tomasulo', () => {
  const enElPaso = (paso: number): readonly Solido[] =>
    montajeDeTomasulo({ recorrido: 'la-suma-adelanta-a-la-division', paso }).solidos;
  const cual = (paso: number, id: string): Solido | undefined =>
    enElPaso(paso).find((solido) => solido.id === id);

  test('los números de memoria tienen el sitio reservado y vacío hasta que llegan', () => {
    const deQue = (id: string) => [0, 1, 2, 3, 4, 5].map((paso) => cual(paso, id)?.material);
    expect(deQue('dividendo')).toEqual(['papel', 'papel', 'papel', 'papel', 'papel', 'dato']);
    expect(deQue('sumando')).toEqual([undefined, undefined, undefined, 'papel', 'papel', 'dato']);
  });

  test.each([
    { paso: 6, valor: 'suma', etiqueta: 'sale-la-suma', numero: '10' },
    { paso: 7, valor: 'cociente-en-el-bus', etiqueta: 'sale-la-division', numero: '8' },
  ])('en el paso $paso pasa un valor por debajo de F0 con un $numero al lado', (salida) => {
    const valor = cual(salida.paso, salida.valor);
    const etiqueta = cual(salida.paso, salida.etiqueta);
    expect([valor?.pieza, etiqueta?.pieza]).toEqual(['bus', 'bus']);
    expect(etiqueta?.impresos?.map(({ texto }) => texto)).toEqual([salida.numero]);
    expect(valor?.en[0]).toBe(cual(salida.paso, 'bandeja-registros')?.en[0]);
  });

  test('une los cinco sitios que ponen o recogen valores', () => {
    const solidos = enElPaso(0);
    const tocan = (uno: Solido, otro: Solido): boolean => {
      const [a, b] = [esquinas(uno), esquinas(otro)];
      return ([0, 1, 2] as const).every((eje) => {
        const [deA, deB] = [a.map((v) => v[eje]), b.map((v) => v[eje])];
        return Math.max(...deA) + POCO >= Math.min(...deB) && Math.max(...deB) + POCO >= Math.min(...deA);
      });
    };
    const cables = sonDe(solidos, 'bus');
    for (const pieza of [
      'bufer-de-carga',
      'registros',
      'estaciones-de-suma',
      'estaciones-de-multiplicar',
      'bufer-de-guardado',
    ]) {
      const bandeja = solidos.find(({ id }) => id === `bandeja-${pieza}`);
      expect(bandeja !== undefined && cables.some((cable) => tocan(cable, bandeja)), pieza).toBe(true);
    }
  });
});
