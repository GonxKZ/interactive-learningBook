/**
 * De mucho a uno solo. Al fondo, los bloques de la rejilla. En medio, el 3 abierto, con sus 256 hilos de pie y su
 * memoria al lado, y a la derecha, el hilo 232 visto de cerca. Delante, las tres listas y el sitio que le toca. Lo que
 * se sigue de un nivel a otro es de cobre.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Copias, Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const NIVELES = ['rejilla', 'bloque', 'warp', 'hilo', 'sitio'] as const;
type Nivel = (typeof NIVELES)[number];

export interface Estado {
  /** Hasta qué nivel se ha abierto ya. Lo de dentro está todavía por enseñar. */
  readonly abierto: Nivel;
  readonly mira: Nivel | null;
}
export const REPOSO: Estado = { abierto: 'sitio', mira: null };

export const estadoDelPaso = pasosDe({
  'hasta-el-dato': NIVELES.map((nivel): Estado => ({ abierto: nivel, mira: nivel })),
}) satisfies EstadoDelPaso<Estado>;

const abre = ({ abierto }: Estado, nivel: Nivel): boolean =>
  NIVELES.indexOf(abierto) >= NIVELES.indexOf(nivel);
const luzDe = ({ mira }: Estado, nivel: Nivel): number => (mira === nivel ? 1 : 0);

/* — Las cuentas ———————————————————————————————————————————————————————————————— */

const BLOQUES = 3907;
const HILOS = 256;
const DE_UN_WARP = 32;
export const BLOQUE = 3;
export const HILO = 232;
export const SITIO = BLOQUE * HILOS + HILO;
const WARPS = HILOS / DE_UN_WARP;
/** En qué grupo de 32 está el hilo, y qué lugar ocupa en él. */
const SU_WARP = Math.floor(HILO / DE_UN_WARP);
const SU_LUGAR = HILO % DE_UN_WARP;

/* — Dónde va cada cosa ————————————————————————————————————————————————————————— */

const SUELO = 0.4;
/** Lo que no se ha abierto se queda dentro del cartón, donde no se ve. */
const DENTRO = 0.1;
const LADO = 22.8;
const interfaz = (texto: string, cuerpo: number, en: Impreso['en'], tinta?: Impreso['tinta']): Impreso =>
  letra(texto, cuerpo, en, { letra: 'interfaz', ...(tinta !== undefined && { tinta }) });

const REJILLA = { z: -7.2, fondo: 4.8, fila: -8, rotulos: -5.6 };
const ABIERTO = { izquierda: -LADO, derecha: 9.4, atras: -4.2, delante: 6 };
const CERCA = { izquierda: 10, derecha: LADO };
const LISTAS = { atras: 6.6, delante: 13.8 };

/** Una mesa de cartón, de borde a borde. */
const mesa = (
  id: string,
  pieza: string,
  { izquierda, derecha, atras, delante }: typeof ABIERTO,
  mas: Mas,
): Solido =>
  caja(
    id,
    pieza,
    [(izquierda + derecha) / 2, 0, (atras + delante) / 2],
    [derecha - izquierda, SUELO, delante - atras],
    'carton',
    mas,
  );

/** Un hilo tendido, o recogido en su principio si todavía no toca. */
const tendido = (
  id: string,
  pieza: string,
  [de, a]: readonly [V3, V3],
  { esta, radio = 0.07, arco = 0, luz = 0 }: { esta: boolean; radio?: number; arco?: number; luz?: number },
  mas: Mas = {},
): Solido => ({
  ...mas,
  id,
  pieza,
  forma: 'hilo',
  en: esta ? de : [de[0], DENTRO, de[2]],
  hasta: esta ? a : [de[0], DENTRO + 0.01, de[2]],
  radio: esta ? radio : 0.001,
  arco: esta ? arco : 0,
  luz,
  material: 'cobre',
});

/* — La rejilla ————————————————————————————————————————————————————————————————— */

const LOSA = { ancho: 2.55, paso: 2.95, primera: -21.2, alto: 1.1, fondo: 2.5 };
const enRejilla = (bloque: number): number => LOSA.primera + bloque * LOSA.paso;
/** El clúster más grande que vale en todas las tarjetas que los tienen. */
const DE_UN_CLUSTER = 8;
/** Los de después, cada vez más pequeños: son demasiados para dibujarlos. */
const CADA_VEZ_MENOS = Array.from({ length: 12 }, (_, i) => 2.1 * 0.81 ** i);
const ULTIMA = { ancho: 5.4, x: 19.7 };

function rejilla(estado: Estado): readonly Solido[] {
  const luz = luzDe(estado, 'rejilla');
  const mas: Mas = { aparte: [0, 0, -2.5], turno: 0.4 };
  const losa = (bloque: number, x: number, ancho: number, texto?: string): Solido =>
    caja(
      `losa-${String(bloque)}`,
      'rejilla',
      [x, SUELO, REJILLA.fila],
      [ancho, LOSA.alto, LOSA.fondo],
      'ceramica',
      {
        ...mas,
        luz,
        impresos: texto === undefined ? [] : [interfaz(texto, 1.9, [0, 0])],
      },
    );
  const pequenas = CADA_VEZ_MENOS.map((ancho, i) => {
    const antes = CADA_VEZ_MENOS.slice(0, i).reduce((suma, uno) => suma + uno + 0.16, 0);
    return losa(
      DE_UN_CLUSTER + 1 + i,
      enRejilla(DE_UN_CLUSTER) + LOSA.ancho / 2 + 0.8 + antes + ancho / 2,
      ancho,
    );
  });
  return [
    mesa(
      'mesa-de-la-rejilla',
      'rejilla',
      {
        izquierda: -LADO,
        derecha: LADO,
        atras: REJILLA.z - REJILLA.fondo / 2,
        delante: REJILLA.z + REJILLA.fondo / 2,
      },
      {
        ...mas,
        impresos: [interfaz(`${String(BLOQUES)} bloques`, 1.95, [4.8, REJILLA.rotulos - REJILLA.z])],
      },
    ),
    ...Array.from({ length: DE_UN_CLUSTER + 1 }, (_, bloque) => {
      const suya = losa(bloque, enRejilla(bloque), LOSA.ancho, String(bloque));
      if (bloque !== BLOQUE) return suya;
      return {
        ...suya,
        pieza: 'rejilla/bloque',
        material: 'cobre' as const,
        luz: luz + luzDe(estado, 'bloque'),
      };
    }),
    ...pequenas,
    losa(BLOQUES - 1, ULTIMA.x, ULTIMA.ancho, String(BLOQUES - 1)),
  ];
}

/** Un marco alrededor de los ocho primeros. Esta tarjeta no los agrupa, pero otras sí. */
function cluster(): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0, -2.5], turno: 0.4 };
  const [desde, hasta] = [
    enRejilla(0) - LOSA.ancho / 2 - 0.25,
    enRejilla(DE_UN_CLUSTER - 1) + LOSA.ancho / 2 + 0.25,
  ];
  const [ancho, fondo] = [hasta - desde, LOSA.fondo + 0.5];
  const barra = (id: string, dx: number, dz: number, mide: V3): Solido =>
    caja(
      `cluster-${id}`,
      'rejilla/cluster',
      [(desde + hasta) / 2 + dx, SUELO, REJILLA.fila + dz],
      mide,
      'aluminio',
      mas,
    );
  return [
    barra('atras', 0, -fondo / 2, [ancho, 0.3, 0.14]),
    barra('delante', 0, fondo / 2, [ancho, 0.3, 0.14]),
    barra('izquierda', -ancho / 2, 0, [0.14, 0.3, fondo]),
    barra('derecha', ancho / 2, 0, [0.14, 0.3, fondo]),
    caja('cluster-letrero', 'rejilla/cluster', [-18.4, 0.2, REJILLA.rotulos], [6.2, 0.24, 1.5], 'papel', {
      ...mas,
      impresos: [interfaz('clúster', 1.45, [0, 0])],
    }),
  ];
}

/* — El bloque 3, abierto ———————————————————————————————————————————————————————— */

const PIE = { ancho: 0.42, fondo: 0.5, alto: 0.75, x: -12.1, z: -3.3, paso: 0.58, entreFilas: 0.92 };
/** El último grupo se separa de los demás en cuanto se habla de él. */
const APARTADO = 0.5;
const enX = (lugar: number): number => PIE.x + lugar * PIE.paso;
const enZ = (warp: number): number => PIE.z + warp * PIE.entreFilas;
const suFila = (estado: Estado): number => enZ(SU_WARP) + (abre(estado, 'warp') ? APARTADO : 0);
/** A los dos lados de una fila, el número de su primer hilo y el del último. */
const NUMERO = 1.5;
const A_LA_IZQUIERDA = enX(0) - 1.9;
const A_LA_DERECHA = enX(DE_UN_WARP - 1) + 1.7;
const deLaFila = (warp: number, [x, z]: readonly [number, number]): readonly Impreso[] => [
  letra(String(warp * DE_UN_WARP), NUMERO, [A_LA_IZQUIERDA - x, enZ(warp) - z]),
  letra(String((warp + 1) * DE_UN_WARP - 1), NUMERO, [A_LA_DERECHA - x, enZ(warp) - z]),
];

const dePie = (
  id: string,
  pieza: string,
  z: number,
  copias: Copias,
  { esta, luz }: { esta: boolean; luz: number },
  mas: Mas,
): Solido => ({
  ...mas,
  id,
  pieza,
  forma: 'caja',
  en: [enX(0), esta ? SUELO : DENTRO, z],
  mide: [PIE.ancho, esta ? PIE.alto : 0.1, PIE.fondo],
  copias,
  luz: esta ? luz : 0,
  material: 'ceramica',
});

function bloque(estado: Estado): readonly Solido[] {
  const esta = abre(estado, 'bloque');
  const luz = luzDe(estado, 'bloque');
  const centro = (ABIERTO.izquierda + ABIERTO.derecha) / 2;
  const medio = (ABIERTO.atras + ABIERTO.delante) / 2;
  const mas: Mas = { aparte: [-1.5, 0, 0], turno: 0.6 };
  const z = suFila(estado);
  // Sube, y no se adelanta: delante está el nombre del bloque.
  const delWarp: Mas = { aparte: [-1.5, 1.6, 0], turno: 0.2 };
  const enMedio = (A_LA_IZQUIERDA + A_LA_DERECHA) / 2;
  return [
    mesa('mesa-del-bloque', 'rejilla/bloque', ABIERTO, {
      ...mas,
      impresos: [
        interfaz(`bloque ${String(BLOQUE)}`, 1.5, [enX(DE_UN_WARP / 2) - centro, 5.2 - medio]),
        ...(esta ? deLaFila(0, [centro, medio]) : []),
      ],
    }),
    dePie(
      'hilos',
      'rejilla/bloque',
      enZ(0),
      { cuantas: [DE_UN_WARP, 1, WARPS - 1], paso: [PIE.paso, 0, PIE.entreFilas] },
      { esta, luz },
      { ...mas, aparte: [-1.5, 1, 0] },
    ),
    caja(
      'mesa-del-warp',
      'rejilla/bloque/warp',
      [enMedio, esta ? 0.2 : DENTRO, z],
      esta ? [A_LA_DERECHA - A_LA_IZQUIERDA + 3, SUELO - 0.14, 1.3] : [1, 0.1, 1],
      'papel',
      { ...delWarp, impresos: esta ? deLaFila(SU_WARP, [enMedio, enZ(SU_WARP)]) : [] },
    ),
    dePie(
      'hilos-del-warp',
      'rejilla/bloque/warp',
      z,
      { cuantas: [DE_UN_WARP, 1, 1], paso: [PIE.paso, 0, 0], menos: [SU_LUGAR, 0, 0] },
      { esta, luz: Math.max(luz, luzDe(estado, 'warp')) },
      delWarp,
    ),
    // Es la misma losa, vista por dentro.
    tendido(
      'se-abre',
      'rejilla/bloque',
      [
        [enRejilla(BLOQUE), SUELO + LOSA.alto, REJILLA.fila + LOSA.fondo / 2 - 0.4],
        [enRejilla(BLOQUE), SUELO, ABIERTO.atras + 0.3],
      ],
      { esta, radio: 0.16, arco: 0.5, luz },
      mas,
    ),
  ];
}

const MEMORIA = { x: -19.1, ancho: 6.7, atras: -3.8, delante: 5.6 };
function memoria(estado: Estado): readonly Solido[] {
  const esta = abre(estado, 'bloque');
  const { x, ancho, atras, delante } = MEMORIA;
  const z = (atras + delante) / 2;
  const mas: Mas = { aparte: [-3.2, 0, 0], turno: 0.6 };
  const [columnas, filas, paso, grosor] = [6, 7, 1.02, 0.35];
  return [
    caja(
      'memoria-base',
      'rejilla/bloque/memoria',
      [x, esta ? SUELO : DENTRO, z],
      [ancho, esta ? grosor : 0.1, delante - atras],
      'silicio',
      { ...mas, impresos: esta ? [interfaz('memoria', 1.5, [0, delante - z - 0.95], 'claro')] : [] },
    ),
    {
      ...mas,
      id: 'memoria-celdas',
      pieza: 'rejilla/bloque/memoria',
      forma: 'caja',
      en: [x - ((columnas - 1) * paso) / 2, esta ? SUELO + grosor : DENTRO, atras + 0.75],
      mide: [0.8, esta ? 0.3 : 0.1, 0.8],
      copias: { cuantas: [columnas, 1, filas], paso: [paso, 0, paso] },
      material: 'oro',
    },
  ];
}

/* — El hilo 232, de cerca ————————————————————————————————————————————————————————— */

const GRANDE: V3 = [3.5, 2, 3.5];
const EN_GRANDE: V3 = [12.5, SUELO, -1.3];
/** El resultado de la cuenta. De aquí sale el hilo hasta el sitio. */
const RESULTADO: V3 = [13.6, SUELO, 4.9];

function hilo(estado: Estado): readonly Solido[] {
  const esta = abre(estado, 'hilo');
  const luz = luzDe(estado, 'hilo');
  const pieza = 'rejilla/bloque/warp/hilo';
  const medio = (ABIERTO.atras + ABIERTO.delante) / 2;
  const mas: Mas = { aparte: [2.5, 0, 0], turno: 0.6 };
  const x = enX(SU_LUGAR);
  const z = suFila(estado);
  const abiertoElBloque = abre(estado, 'bloque');
  const alto = esta ? PIE.alto * 2.2 : PIE.alto;
  const [grandeX, , grandeZ] = EN_GRANDE;
  const de = (id: string, en: V3, mide: V3, material: Solido['material'], otras: Mas = {}): Solido =>
    caja(id, pieza, esta ? en : [en[0], DENTRO, en[2]], esta ? mide : [mide[0], 0.1, mide[2]], material, {
      ...mas,
      ...otras,
    });
  const [programa, registros] = [16.6, 20.6];
  return [
    mesa(
      'mesa-del-hilo',
      pieza,
      { ...ABIERTO, ...CERCA },
      {
        ...mas,
        impresos: esta
          ? [
              letra(`${String(BLOQUE)} · ${String(HILOS)} + ${String(HILO)}`, 1.4, [0, 3 - medio]),
              letra(`= ${String(SITIO)}`, 1.4, [0, 4.75 - medio]),
            ]
          : [],
      },
    ),
    caja(
      'hilo',
      pieza,
      [x, abiertoElBloque ? SUELO : DENTRO, z],
      [PIE.ancho, abiertoElBloque ? alto : 0.1, PIE.fondo],
      'cobre',
      {
        luz: Math.max(luzDe(estado, 'bloque'), luzDe(estado, 'warp')),
        aparte: [-1.5, 2.2, 0],
        turno: 0.2,
      },
    ),
    tendido(
      'de-cerca',
      pieza,
      [
        [x, SUELO + PIE.alto * 2.2, z],
        [grandeX - GRANDE[0] / 2 + 0.3, SUELO + GRANDE[1], grandeZ + 1],
      ],
      { esta, radio: 0.09, arco: 1.1, luz },
    ),
    de('hilo-grande', EN_GRANDE, GRANDE, 'cobre', {
      luz,
      impresos: esta ? [interfaz(String(HILO), 1.7, [0, 0])] : [],
    }),
    // Por dónde va en el programa.
    de('programa', [programa, SUELO, -1.4], [3.4, 0.2, 4.2], 'papel'),
    ...Array.from({ length: 6 }, (_, renglon) => {
      const largo = [2.6, 2.1, 2.7, 2.3, 2.7, 1.2][renglon] ?? 2;
      const aqui = renglon === 3;
      return de(
        `renglon-${String(renglon)}`,
        [programa - 1.35 + largo / 2, SUELO + 0.2, -3 + renglon * 0.64],
        [largo, aqui ? 0.35 : 0.12, 0.3],
        aqui ? 'cobre' : 'aluminio',
      );
    }),
    // Lo que tiene apuntado.
    ...Array.from({ length: 5 }, (_, i) =>
      de(`registro-${String(i)}`, [registros, SUELO, -3.1 + i * 0.86], [3.2, 0.5, 0.7], 'aluminio', {
        tono: i % 2 === 0 ? 0 : -0.25,
      }),
    ),
  ];
}

/* — Las tres listas ———————————————————————————————————————————————————————————————— */

const TIRA = { izquierda: -20, trozo: 6.6, fondo: 1.4, alto: 0.5, z: 7.7, paso: 1.6 };
const enTira = (sitio: number): number => TIRA.izquierda + (sitio / HILOS) * TIRA.trozo;
const DE_LA_TIRA = ['a', 'b', 'c'] as const;
const PIES = 12.75;
const DE_LISTA = 1.95;

function listas(estado: Estado): readonly Solido[] {
  // Los 256 números del bloque 3, desde que se habla de él.
  const suyos = abre(estado, 'bloque') ? BLOQUE : null;
  const mas: Mas = { aparte: [0, 0, 2.5], turno: 0.4 };
  const medio = (LISTAS.atras + LISTAS.delante) / 2;
  const trozos = [0, 1, 2, 3, 4].map((cual) => ({ cual, desde: enTira(cual * HILOS), ancho: TIRA.trozo }));
  const resto = Array.from({ length: 9 }, (_, i) => 2.15 * 0.8 ** i);
  const finales = resto.map((ancho, i) => ({
    cual: 5 + i,
    desde: enTira(5 * HILOS) + resto.slice(0, i).reduce((suma, uno) => suma + uno, 0),
    ancho,
  }));
  return [
    mesa(
      'mesa-de-las-listas',
      'listas',
      { izquierda: -LADO, derecha: LADO, ...LISTAS },
      {
        ...mas,
        impresos: [
          ...DE_LA_TIRA.map((nombre, i) => letra(nombre, DE_LISTA, [-21.4, TIRA.z + i * TIRA.paso - medio])),
          ...[0, 1, 2, 3].map((cual) => {
            const texto = String(cual * HILOS);
            return letra(texto, DE_LISTA, [
              enTira(cual * HILOS) + 0.3 * DE_LISTA * texto.length,
              PIES - medio,
            ]);
          }),
          letra('999 999', DE_LISTA, [LADO - 4.7, PIES - medio]),
        ],
      },
    ),
    ...DE_LA_TIRA.flatMap((nombre, i) =>
      [...trozos, ...finales].map(({ cual, desde, ancho }) =>
        caja(
          `lista-${nombre}-${String(cual)}`,
          'listas',
          [desde + ancho / 2, SUELO, TIRA.z + i * TIRA.paso],
          [ancho - 0.08, TIRA.alto, TIRA.fondo],
          cual === suyos ? 'cobre' : 'papel',
          { ...mas, tono: cual === suyos ? 0.55 : cual % 2 === 0 ? 0 : -0.14 },
        ),
      ),
    ),
  ];
}

function sitio(estado: Estado): readonly Solido[] {
  const esta = abre(estado, 'sitio');
  const luz = luzDe(estado, 'sitio');
  const mas: Mas = { aparte: [0, 1, 2.5], turno: 0.3 };
  const x = enTira(SITIO + 0.5);
  const ultima = TIRA.z + (DE_LA_TIRA.length - 1) * TIRA.paso;
  return [
    ...DE_LA_TIRA.map((nombre, i) =>
      caja(
        `sitio-${nombre}`,
        'listas/sitio',
        [x, esta ? SUELO : DENTRO, TIRA.z + i * TIRA.paso],
        [0.45, esta ? 1.2 : 0.1, TIRA.fondo],
        'cobre',
        { ...mas, luz },
      ),
    ),
    caja(
      'sitio-numero',
      'listas/sitio',
      [x, esta ? SUELO : DENTRO, PIES],
      esta ? [3.6, 0.25, 1.5] : [1, 0.1, 1],
      'papel',
      {
        ...mas,
        luz,
        impresos: esta ? [letra(String(SITIO), 1.5)] : [],
      },
    ),
    tendido(
      'hasta-el-sitio',
      'listas/sitio',
      [RESULTADO, [x, SUELO + 1.2, ultima]],
      { esta, radio: 0.1, arco: 1.4, luz },
      mas,
    ),
  ];
}

const solidos = (estado: Estado): readonly Solido[] => [
  ...rejilla(estado),
  ...cluster(),
  ...bloque(estado),
  ...memoria(estado),
  ...hilo(estado),
  ...listas(estado),
  ...sitio(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidos(REPOSO), { grados: -10, altura: 50 }).pose;

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
