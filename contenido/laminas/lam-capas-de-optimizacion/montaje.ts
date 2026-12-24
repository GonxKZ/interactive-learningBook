/**
 * Un circuito que se recorre como las agujas del reloj. Por arriba, tres archivos pasan cada uno por su túnel, al enlazar
 * se copian lo que les hace falta y sale una tira de bloques, que es el ejecutable. Por abajo, la tira se vuelve a
 * ordenar, trabaja en los servidores y deja muestras, y de ahí salen dos vueltas: una hasta el principio y otra que no
 * pasa de la tira.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Encendido = 'compilar' | 'enlazar' | 'ordenar' | 'muestras' | 'vuelta' | null;

export interface Estado {
  /** Hasta dónde ha llegado el programa: 1, compilado; 2, enlazado; 3, ordenado; 4, con sus muestras. */
  readonly fase: 1 | 2 | 3 | 4;
  readonly enciende: Encendido;
}

export const REPOSO: Estado = { fase: 4, enciende: null };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-vuelta-entera': [
    { fase: 1, enciende: 'compilar' },
    { fase: 2, enciende: 'enlazar' },
    { fase: 3, enciende: 'ordenar' },
    { fase: 4, enciende: 'muestras' },
    { fase: 4, enciende: 'vuelta' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const X = { fuente: -20.4, tunel: -12.8, objeto: -7.8, indice: -0.6, unido: 6, tira: 18.4 } as const;
const Z = { calles: [-10.6, -7, -3.4], abajo: 6.4 } as const;
const ARCHIVOS = ['a', 'b', 'c'] as const;

const luzSi = (enciende: Encendido, ...cuales: readonly Encendido[]): number =>
  cuales.includes(enciende) ? 1 : 0;

/** Lo de una estación, sobre una bandeja a su medida y con el nombre delante. `fijos` es lo que no se mueve de ella. */
function estacion(
  pieza: string,
  nombre: string,
  suyos: readonly Solido[],
  fijos: readonly Solido[] = suyos,
): readonly Solido[] {
  const suelo = bandeja(`suelo-${pieza}`, pieza, fijos, { margen: 0.6, grosor: SUELO });
  if (suelo.forma !== 'caja') return suyos;
  const [ancho, , fondo] = suelo.mide;
  return [
    suelo,
    ...suyos,
    tarjeta(`nombre-${pieza}`, pieza, [suelo.en[0], 0, suelo.en[2] + fondo / 2 + 1.1], {
      renglones: [nombre],
      cuerpo: 1.3,
      ancho,
      letra: 'interfaz',
      grosor: 0.25,
    }),
  ];
}

const fuente = (): readonly Solido[] =>
  estacion(
    'fuente',
    'fuente',
    ARCHIVOS.map((cual, i) =>
      tarjeta(`fuente-${cual}`, 'fuente', [X.fuente, SUELO, Z.calles[i] ?? 0], {
        renglones: [`${cual}.cpp`],
        cuerpo: 1.35,
        ancho: 5.2,
        fondo: 2.6,
        grosor: 0.2,
      }),
    ),
  );

/** Cada archivo sale de su túnel a medio compilar, con un resumen encima. */
function compilar({ enciende }: Estado): readonly Solido[] {
  const luz = luzSi(enciende, 'compilar', 'vuelta');
  const suyos = ARCHIVOS.flatMap((cual, i): readonly Solido[] => {
    const z = Z.calles[i] ?? 0;
    return [
      caja(`tunel-${cual}`, 'compilar', [X.tunel, SUELO, z], [3.6, 2, 2.7], 'laca', { luz }),
      caja(`objeto-${cual}`, 'compilar/intermedia', [X.objeto, SUELO, z], [4.4, 0.8, 2.7], 'cobre', {
        luz: luz * 0.6,
        impresos: [letra(`${cual}.o`, 1.05, [0, -0.78])],
        aparte: [0, 1.2, 0],
        turno: 0.4,
      }),
      caja(`resumen-${cual}`, 'compilar/resumen', [X.objeto, SUELO + 0.8, z + 0.72], [3.9, 0.2, 1.2], 'oro', {
        luz: luz * 0.6,
        impresos: [letra('resumen', 0.8)],
        aparte: [3.6, 1.2, 0],
        turno: 0,
      }),
    ];
  });
  return estacion('compilar', 'compilar', suyos);
}

/** El índice junta los tres resúmenes, y con él `a` se lleva una copia de una función de `b`. */
function enlazar({ fase, enciende }: Estado): readonly Solido[] {
  const luz = luzSi(enciende, 'enlazar');
  const unido = fase >= 2;
  const suyos = [
    caja('indice', 'enlazar/indice', [X.indice, SUELO, Z.calles[1]], [4.6, 0.5, 7.8], 'ceramica', {
      luz: luz * 0.4,
      impresos: [letra('índice', 1.15, [0, -3.1], { letra: 'interfaz' })],
    }),
    ...ARCHIVOS.map((cual, i) => {
      // Hasta que se enlaza, la copia del resumen está debajo del suyo.
      const en: V3 = unido
        ? [X.indice, SUELO + 0.5, (Z.calles[1] ?? 0) - 0.7 + i * 1.7]
        : [X.objeto, SUELO + 0.82, (Z.calles[i] ?? 0) + 0.72];
      return caja(`ficha-${cual}`, 'enlazar/indice', en, unido ? [3.8, 0.2, 1.3] : [3.4, 0.1, 0.9], 'oro', {
        luz,
        impresos: unido ? [letra(`de ${cual}`, 1)] : [],
        aparte: [0, 0.5, 1.9],
        turno: 0,
      });
    }),
    ...ARCHIVOS.map((cual, i) =>
      caja(`unido-${cual}`, 'enlazar/importar', [X.unido, SUELO, Z.calles[i] ?? 0], [7, 0.8, 2.7], 'cobre', {
        luz: luz * 0.4,
        impresos: [letra(cual, 1.2, [-2.6, 0])],
        aparte: [0, 1.2, 0],
        turno: 0.4,
      }),
    ),
    caja(
      'cuadrado',
      'enlazar/importar',
      [X.unido + 0.85, SUELO + 0.8, Z.calles[1]],
      [4.9, 0.3, 1.5],
      'papel',
      {
        impresos: [letra('cuadrado', 0.88)],
        aparte: [0, 1.2, 0],
        turno: 0.4,
      },
    ),
    caja(
      'copia-de-cuadrado',
      'enlazar/importar',
      [X.unido + 0.85, SUELO + (unido ? 0.8 : 0.82), Z.calles[unido ? 0 : 1]],
      unido ? [4.9, 0.3, 1.5] : [4.7, 0.2, 1.3],
      'dato',
      {
        luz: unido ? 0.6 + 0.4 * luz : 0,
        impresos: unido ? [letra('cuadrado', 0.88)] : [],
        aparte: [0, 2.6, 0],
        turno: 0,
      },
    ),
  ];
  // Las copias esperan en otra estación, así que la bandeja se mide sin ellas.
  const fijos = suyos.filter(({ id }) => !id.startsWith('ficha-'));
  return estacion('enlazar', 'enlazar', suyos, fijos);
}

/** Los ocho bloques del ejecutable. Los que se usan siempre están repartidos entre los que casi no se usan. */
const BLOQUES = [
  { n: 1, muestras: 5 },
  { n: 2, muestras: 0 },
  { n: 3, muestras: 4 },
  { n: 4, muestras: 0 },
  { n: 5, muestras: 0 },
  { n: 6, muestras: 5 },
  { n: 7, muestras: 1 },
  { n: 8, muestras: 4 },
] as const;
const enLaTira = (sitio: number): number => X.tira + (sitio - (BLOQUES.length - 1) / 2) * 1.5;
/** Primero los que tienen muestras, y luego los demás, sin cambiar el orden entre ellos. */
const ORDENADOS = [...BLOQUES].sort((a, b) => Number(b.muestras > 1) - Number(a.muestras > 1));

function tiras({ fase, enciende }: Estado): readonly Solido[] {
  const bloque = (id: string, pieza: string, n: number, caliente: boolean, en: V3, luz: number, alto = 0.6) =>
    caja(id, pieza, en, [1.4, alto, 2.6], caliente ? 'cobre' : 'ceramica', {
      luz,
      tono: caliente ? 0 : -0.35,
      impresos: [letra(String(n), 1.3)],
    });
  const ordenado = fase >= 3;
  const luz = luzSi(enciende, 'ordenar');
  return [
    ...estacion(
      'binario',
      'el ejecutable',
      BLOQUES.map(({ n, muestras }, i) =>
        bloque(`bloque-${String(n)}`, 'binario', n, muestras > 1, [enLaTira(i), SUELO, Z.calles[1]], 0),
      ),
    ),
    ...estacion(
      'ordenar',
      'reordenar',
      ORDENADOS.map(({ n, muestras }, i) =>
        bloque(
          `movido-${String(n)}`,
          'ordenar',
          n,
          muestras > 1,
          [enLaTira(ordenado ? i : n - 1), SUELO, Z.abajo],
          muestras > 1 ? luz : 0,
        ),
      ),
    ),
  ];
}

function produccion(): readonly Solido[] {
  return estacion(
    'produccion',
    'en marcha',
    [0, 1, 2].flatMap((i) => {
      const x = X.unido - 3.1 + i * 2.7;
      return [
        caja(`servidor-${String(i)}`, 'produccion', [x, SUELO, Z.abajo], [2.3, 3.2, 2.6], 'plastico', {
          tono: 0.15,
        }),
        ...[0.6, 1.4, 2.2].map((alto, cual) =>
          caja(
            `piloto-${String(i)}-${String(cual)}`,
            'produccion',
            [x, SUELO + alto, Z.abajo + 1.32],
            [1.7, 0.28, 0.08],
            'dato',
            { luz: 0.45 },
          ),
        ),
      ];
    }),
  );
}

/** Una ficha por muestra, encima del bloque en el que se tomó. */
function muestras({ fase, enciende }: Estado): readonly Solido[] {
  const x = (i: number): number => X.objeto - 1.4 + (i - 3.5) * 1.35;
  const luz = luzSi(enciende, 'muestras');
  const suyos = BLOQUES.flatMap(({ n, muestras: cuantas }, i): readonly Solido[] => [
    caja(`casilla-${String(n)}`, 'muestras', [x(i), SUELO, Z.abajo + 0.6], [1.25, 0.2, 1.5], 'papel', {
      impresos: [letra(String(n), 1.1)],
    }),
    ...Array.from({ length: fase >= 4 ? cuantas : 0 }, (_, j) =>
      caja(
        `muestra-${String(n)}-${String(j)}`,
        'muestras',
        [x(i), SUELO + j * 0.42, Z.abajo - 0.85],
        [1, 0.36, 1],
        'dato',
        { luz: 0.35 + 0.65 * luz, aparte: [0, j * 0.35, 0], turno: 0.2 },
      ),
    ),
  ]);
  return estacion('muestras', 'muestras', suyos);
}

/** Por dónde vuelve lo que se ha apuntado: hasta el principio, por líneas, o solo hasta la tira, por direcciones. */
function vueltas({ fase, enciende }: Estado): readonly Solido[] {
  const luz = luzSi(enciende, 'vuelta');
  const hechas = fase >= 4;
  const [fondo, borde, delante] = [Z.abajo - 2.6, Z.abajo + 4.3, Z.abajo + 6];
  const [sale, llega] = [X.objeto - 1.4, X.tira] as const;
  const pieza = 'muestras/en-las-direcciones';
  const tramo = (id: string, en: V3, hasta: V3): readonly Solido[] =>
    hechas ? [{ id, pieza, forma: 'hilo', en, hasta, radio: 0.16, material: 'cobre', luz: 0.3 }] : [];
  return [
    ...flecha(
      'al-fuente',
      'muestras/en-el-fuente',
      // A la izquierda del nombre, para no pisarle ninguna letra.
      [X.tunel - 1.6, 0.5, fondo],
      [X.tunel - 1.6, SUELO + 0.2, (Z.calles[2] ?? 0) + 3.6],
      { tendida: hechas, arco: 0.6, radio: 0.18 },
      { luz: hechas ? 0.3 + 0.7 * luz : 0 },
    ),
    tarjeta(
      'por-lineas',
      'muestras/en-el-fuente',
      [X.fuente - 0.2, 0, Z.abajo - 1],
      {
        renglones: ['por líneas', 'del código'],
        cuerpo: 1.15,
        ancho: 7,
        letra: 'interfaz',
        material: 'oro',
        grosor: 0.25,
      },
      { luz },
    ),
    // La otra vuelta pasa por delante de los servidores.
    ...tramo('a-la-tira/sale', [sale, 0.2, borde], [sale, 0.2, delante]),
    ...tramo('a-la-tira/pasa', [sale, 0.2, delante], [llega, 0.2, delante]),
    ...flecha(
      'a-la-tira/llega',
      pieza,
      [llega, 0.2, delante],
      [llega, 0.2, borde],
      { tendida: hechas, arco: 0, radio: 0.16 },
      { luz: hechas ? 0.3 : 0 },
    ),
    tarjeta('por-direcciones', pieza, [X.unido - 0.6, 0.1, delante], {
      renglones: ['por direcciones'],
      cuerpo: 1.15,
      letra: 'interfaz',
      material: 'oro',
      grosor: 0.4,
    }),
  ];
}

/** Por dónde pasa el programa de una estación a otra. */
function caminos({ fase }: Estado): readonly Solido[] {
  const [, medio = 0] = Z.calles;
  const paso = (id: string, de: V3, a: V3, desde: Estado['fase']) =>
    flecha(
      id,
      null,
      de,
      a,
      { tendida: fase >= desde, arco: 0.5, radio: 0.12, material: 'aluminio' },
      { luz: 0 },
    );
  return [
    ...paso('camino-1', [X.fuente + 2.8, 0.8, medio], [X.tunel - 2, 0.8, medio], 1),
    ...paso('camino-2', [X.objeto + 2.4, 0.8, medio], [X.indice - 2.4, 0.8, medio], 2),
    ...paso('camino-3', [X.unido + 3.7, 0.8, medio], [enLaTira(0) - 0.9, 0.8, medio], 2),
    ...paso('camino-4', [X.tira, 0.4, medio + 4.4], [X.tira, 0.9, Z.abajo - 1.5], 3),
    ...paso('camino-5', [enLaTira(0) - 0.9, 0.8, Z.abajo], [X.unido + 3.8, 0.8, Z.abajo], 3),
    ...paso('camino-6', [X.unido - 4.5, 0.8, Z.abajo], [X.objeto + 4.4, 0.8, Z.abajo], 4),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...fuente(),
  ...compilar(estado),
  ...enlazar(estado),
  ...tiras(estado),
  ...produccion(),
  ...muestras(estado),
  ...vueltas(estado),
  ...caminos(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
