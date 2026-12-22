/** Que el núcleo Zen 4 se levante entero en todos los pasos, y que la instrucción esté donde dice el texto. */
import { describe, expect, test } from 'vitest';
import lamina from '#contenido/laminas/lam-nucleo-superescalar-zen-4/lamina.ts';
import { dondeEsta, montaje, REPOSO } from '#contenido/laminas/lam-nucleo-superescalar-zen-4/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-nucleo-superescalar-zen-4/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';

const RECORRIDOS = [
  'una-suma',
  'una-lectura-que-falla',
  'un-salto-mal-predicho',
  'un-bucle',
  'una-lectura-de-la-l2',
  'una-escritura',
] as const;

const pasosDe = (recorrido: Estado['recorrido']) =>
  lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? [];

/** Cada recorrido antes de empezar y en cada uno de sus pasos. */
const ESTADOS = RECORRIDOS.flatMap((recorrido): readonly Estado[] =>
  [null, ...pasosDe(recorrido).keys()].map((paso) => ({ recorrido, paso })),
);

/** 0 con la lámina cerrada y 1 con todas las piezas apartadas. */
const DESPIECES = [0, 1] as const;
type Despiece = (typeof DESPIECES)[number];

/** Las ocho esquinas de lo que ocupa, contando desde la primera copia hasta la última. */
function esquinas(solido: Solido, abierta: Despiece): readonly V3[] {
  if (!('mide' in solido)) return [solido.en];
  const { en, mide, copias, aparte = [0, 0, 0] } = solido;
  const lado = (eje: 0 | 1 | 2): readonly [number, number] => {
    const desde = en[eje] + aparte[eje] * abierta - (eje === 1 ? 0 : mide[eje] / 2);
    const copiado = ((copias?.cuantas[eje] ?? 1) - 1) * (copias?.paso[eje] ?? 0);
    return [desde, desde + mide[eje] + copiado];
  };
  return lado(0).flatMap((x) => lado(1).flatMap((y) => lado(2).map((z): V3 => [x, y, z])));
}

/** El motor acerca la lámina un 5 % al levantarla del papel. */
const AL_LEVANTARLA = 0.95;

/** Si dos sólidos comparten sitio visto desde arriba y el primero no está por encima del segundo. */
function sePisan(uno: Solido, otro: Solido, abierta: Despiece): boolean {
  const [a, b] = [esquinas(uno, abierta), esquinas(otro, abierta)];
  const coincide = (eje: 0 | 2): boolean =>
    Math.min(...a.map((v) => v[eje])) < Math.max(...b.map((v) => v[eje])) &&
    Math.min(...b.map((v) => v[eje])) < Math.max(...a.map((v) => v[eje]));
  return coincide(0) && coincide(2) && Math.min(...a.map((v) => v[1])) < Math.max(...b.map((v) => v[1]));
}

/** Si la línea que va de un punto al ojo atraviesa lo que ocupa un sólido. */
function seCruza(desde: V3, ojo: V3, otro: Solido, abierta: Despiece): boolean {
  const suyas = esquinas(otro, abierta);
  const tramos = ([0, 1, 2] as const).map((eje) => {
    const [bajo, alto] = [Math.min(...suyas.map((v) => v[eje])), Math.max(...suyas.map((v) => v[eje]))];
    const [a, b] = [bajo, alto].map((borde) => (borde - desde[eje]) / (ojo[eje] - desde[eje]));
    return { entra: Math.min(a ?? 0, b ?? 0), sale: Math.max(a ?? 0, b ?? 0) };
  });
  const entra = Math.max(0, ...tramos.map((tramo) => tramo.entra));
  return entra < Math.min(1, ...tramos.map((tramo) => tramo.sale));
}

const solido = (estado: Estado, id: string): Solido | undefined =>
  montaje(estado).solidos.find((cada) => cada.id === id);

const lucesDelBufer = (estado: Estado): readonly number[] => [
  ...(solido(estado, 'entradas')?.copias?.luces ?? []),
];

const ocupadas = (estado: Estado): number => lucesDelBufer(estado).filter((luz) => luz > 0).length;

test('se miran los seis recorridos, que son todos los que hay, en sus cuarenta y siete estados', () => {
  expect([...RECORRIDOS]).toEqual(lamina.recorridos.map(({ id }) => id));
  expect(ESTADOS).toHaveLength(47);
});

describe.each(ESTADOS)('$recorrido, paso $paso', (estado) => {
  const { solidos, pose } = montaje(estado);

  test('están todas las piezas, y ninguna que no exista', () => {
    const dibujadas = new Set(solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
    expect([...dibujadas].sort()).toEqual(lamina.piezas.map(({ id }) => id).sort());
  });

  test('ningún sólido repite nombre', () => {
    expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });

  test('se ilumina la pieza de la que se habla', () => {
    const pieza = pasosDe(estado.recorrido)[estado.paso ?? -1]?.pieza;
    if (pieza === undefined) return;
    expect(solidos.some((cada) => cada.pieza === pieza && (cada.luz ?? 0) >= 0.7)).toBe(true);
  });

  test.each([
    { ancho: 390, alto: 620 },
    { ancho: 1200, alto: 900 },
    { ancho: 1440, alto: 900 },
  ])('nada se sale de un marco de $ancho por $alto, ni cerrada ni abierta', (marco) => {
    const camara = camaraDe({ ...pose, distancia: pose.distancia * AL_LEVANTARLA }, marco);
    const fuera = solidos.filter((cada) =>
      DESPIECES.flatMap((abierta) => esquinas(cada, abierta)).some((esquina) => {
        const { x, y } = proyectar(camara, esquina);
        return x < 0 || x > 1 || y < 0 || y > 1;
      }),
    );
    expect(fuera.map(({ id }) => id)).toEqual([]);
  });

  test('ninguna instrucción se queda dentro de una pieza, ni cerrada ni abierta', () => {
    const instrucciones = solidos.filter(({ id }) => id === 'instruccion' || id.startsWith('otra-'));
    const piezas = solidos.filter((cada) => !instrucciones.includes(cada));
    const tapadas = DESPIECES.flatMap((abierta) =>
      instrucciones.flatMap((una) =>
        piezas.filter((pieza) => sePisan(una, pieza, abierta)).map(({ id }) => `${una.id} en ${id}`),
      ),
    );
    expect(tapadas).toEqual([]);
  });

  test('el rótulo de cada instrucción se ve de punta a punta, sin nada delante, ni cerrada ni abierta', () => {
    const { ojo } = camaraDe({ ...pose, distancia: pose.distancia * AL_LEVANTARLA }, { ancho: 4, alto: 3 });
    const instrucciones = solidos.filter(({ id }) => id === 'instruccion' || id.startsWith('otra-'));
    const tapadas = DESPIECES.flatMap((abierta) =>
      instrucciones.flatMap((una) => {
        const suyas = esquinas(una, abierta);
        const [desde, hasta] = [Math.min(...suyas.map(([x]) => x)), Math.max(...suyas.map(([x]) => x))];
        const arriba = Math.max(...suyas.map(([, y]) => y)) + 0.01;
        const puntos = [0.1, 0.5, 0.9].map((parte): V3 => [
          desde + parte * (hasta - desde),
          arriba,
          una.en[2],
        ]);
        return solidos
          .filter((otro) => otro !== una && puntos.some((punto) => seCruza(punto, ojo, otro, abierta)))
          .map(({ id }) => `${id} tapa ${una.id}${abierta === 1 ? ', abierta' : ''}`);
      }),
    );
    expect(tapadas).toEqual([]);
  });

  test('la instrucción pertenece a la pieza en la que está', () => {
    expect(solido(estado, 'instruccion')?.pieza).toBe(dondeEsta(estado));
  });
});

/** Lo que dice la guía. Los sitios de los planificadores de enteros son de LLVM, y los registros vectoriales, de Agner Fog. */
test.each([
  ['pila-de-retornos', 32],
  ['ventanas', 96],
  ['itlb-l1', 64],
  ['itlb-l2', 64],
  ['cache-de-instrucciones', 64 * 8],
  ['cola-de-bytes', 24],
  ['ranura', 4],
  ['entrada-de-operaciones', 64 * 12],
  ['despacho', 6],
  ['bufer', 320],
  ['retiro', 8],
  ['planificadores', 4 * 24],
  ['registro-fisico', 224],
  ['banderas', 108],
  ['cola-sin-planificar', 64],
  ['planificador-vectorial', 2 * 32],
  ['registros-vectoriales', 192],
  ['combinacion', 8],
  ['fallos-en-curso', 24],
  ['precarga', 5],
  ['recorredor', 6],
  ['cache-de-directorios', 64],
  ['dtlb-l1', 72],
  ['dtlb-l2', 128],
  ['cola-de-escrituras', 64],
  ['cola-de-lecturas', 48 + 88],
  ['cache-de-datos', 64 * 8],
  ['l2', 8],
])('«%s» tiene %i fichas', (pieza, cuantas) => {
  const suyas = montaje(REPOSO).solidos.flatMap((cada) =>
    cada.pieza === pieza && cada.copias !== undefined ? [cada.copias.cuantas] : [],
  );
  expect(suyas.map(([x, y, z]) => x * y * z)).toEqual([cuantas]);
});

describe('dónde está la instrucción', () => {
  const sitios = (recorrido: Estado['recorrido']): readonly string[] =>
    [...pasosDe(recorrido).keys()].map((paso) => dondeEsta({ recorrido, paso }));

  test('una suma pasa por todas las piezas que se nombran', () => {
    expect(sitios('una-suma')).toEqual(pasosDe('una-suma').map(({ pieza }) => pieza));
  });

  test('una lectura que falla se queda esperando en la caché de datos', () => {
    expect(sitios('una-lectura-que-falla')).toEqual([
      'direcciones',
      'memoria',
      'cache-de-datos',
      'cache-de-datos',
      'cache-de-datos',
      'cache-de-datos',
    ]);
  });

  test('un salto no se mueve de su unidad cuando ya se ha resuelto', () => {
    expect(sitios('un-salto-mal-predicho')).toEqual(['predictor', 'bufer', 'saltos', 'saltos', 'saltos']);
  });

  test('en el búfer está encima de su entrada, y no en medio de los sitios libres', () => {
    const estado = { recorrido: 'un-salto-mal-predicho', paso: 1 } as const;
    const [pastilla, casillas] = [solido(estado, 'instruccion'), solido(estado, 'entradas')];
    // La más clara de todas es la suya.
    const suya = lucesDelBufer(estado).indexOf(255);
    const [x = 0, , z = 0] = casillas?.copias?.paso ?? [];
    expect(suya).toBeGreaterThanOrEqual(0);
    expect(pastilla?.en[0]).toBeCloseTo((casillas?.en[0] ?? 0) + (suya % 40) * x);
    expect(pastilla?.en[2]).toBeCloseTo((casillas?.en[2] ?? 0) + Math.floor(suya / 40) * z);
  });

  test('una vuelta del bucle no va al predictor: espera traducida', () => {
    const cache = 'cache-de-operaciones';
    expect(sitios('un-bucle').slice(0, 5)).toEqual([
      'decodificador',
      cache,
      cache,
      cache,
      'entrada-de-operaciones',
    ]);
  });

  test('una lectura espera en su cola, y después en la caché hasta que llega la línea', () => {
    expect(sitios('una-lectura-de-la-l2')).toEqual([
      'direcciones',
      'cola-de-lecturas',
      'cola-de-lecturas',
      'cola-de-lecturas',
      'cache-de-datos',
      'cache-de-datos',
      'cache-de-datos',
      'registros',
      'retiro',
    ]);
  });

  test('la lectura que pide lo que lleva una escritura está en su cola hasta que se lo dan', () => {
    const suya = [0, 1, 2, 3, 4].map(
      (paso) => solido({ recorrido: 'una-escritura', paso }, 'otra-mov rcx, [rbx]')?.pieza,
    );
    expect(suya).toEqual(['cola-de-lecturas', 'cola-de-lecturas', 'cola-de-lecturas', undefined, undefined]);
  });

  test('las que no necesitan el dato la adelantan y se quedan en el búfer', () => {
    const recorrido = 'una-lectura-que-falla';
    const deLaSuma = [null, 0, 1, 2, 3, 4, 5].map((paso) => solido({ recorrido, paso }, 'otra-add')?.pieza);
    const cola = 'planificadores';
    expect(deLaSuma).toEqual([cola, cola, cola, cola, 'alu-2-y-3', 'bufer', 'bufer']);
  });
});

describe('lo lleno que está el búfer', () => {
  test('detrás de la lectura se llena hasta la última de las 320', () => {
    const cuantas = [0, 1, 2, 3, 4, 5].map((paso) => ocupadas({ recorrido: 'una-lectura-que-falla', paso }));
    expect(cuantas).toEqual([...cuantas].sort((a, b) => a - b));
    expect(cuantas.at(-1)).toBe(320);
  });

  test('al saber que la rama no era, desaparecen las de detrás del salto y se queda él', () => {
    const recorrido = 'un-salto-mal-predicho';
    const [antes, despues] = [2, 3].map((paso) => lucesDelBufer({ recorrido, paso }));
    expect(antes?.filter((luz) => luz === 170)).toHaveLength(69);
    expect(despues?.filter((luz) => luz === 170)).toHaveLength(0);
    expect(despues?.indexOf(255)).toBe(antes?.indexOf(255));
  });

  test('la más antigua está junto al retiro, y se retira por columnas de ocho', () => {
    const luces = lucesDelBufer({ recorrido: 'una-lectura-que-falla', paso: 0 });
    expect(luces.flatMap((luz, sitio) => (luz > 0 ? [sitio % 40] : []))).toEqual(Array(8).fill(39));
  });

  test('cada estado avisa al motor de que las luces han cambiado', () => {
    const ediciones = ESTADOS.map((estado) => solido(estado, 'entradas')?.copias?.edicion);
    expect(new Set(ediciones).size).toBe(ESTADOS.length);
  });
});
