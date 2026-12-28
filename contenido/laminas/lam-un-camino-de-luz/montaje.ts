/**
 * El cuarto de `cuarto.hpp`, a escala, abierto por delante y por la derecha. Del techo quedan el borde y una tira al fondo,
 * que es donde rebota el camino. Los cinco puntos son los que da `uno.cpp`, y por eso las distancias salen.
 *
 * Los rayos van en estaño mientras la luz es blanca y en cobre desde que ha tocado la pared roja. A la derecha del cuarto
 * están las dos cuentas, con una barra y un número por color.
 *
 * Una unidad es un centímetro de papel, y un metro del cuarto son dos.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** El cuarto, en metros. El suelo está en 0 y el fondo, en la z menor. */
export const CUARTO = { izquierda: -3.7, derecha: 3.7, techo: 4, fondo: -2.5, puerta: 7 } as const;
export const CANICAS = [
  { cual: 'mate', x: -2.2, material: 'ceramica', tono: 0.2 },
  { cual: 'vidrio', x: 0, material: 'vidrio', tono: 0.3 },
  { cual: 'metal', x: 2.2, material: 'estaño', tono: 0 },
] as const;
export const LAMPARA = { x: 0, z: 0.5, lado: 1 } as const;
export const OJO: V3 = [0, 1.9, 6.8];

/** Por dónde pasa el camino 338 069, del ojo a la lámpara. */
export const SITIOS = [
  { de: 'camino/al-suelo', en: [-1.5088, 0, -2.1153] },
  { de: 'camino/a-la-pared', en: [-3.7, 2.5859, -0.9645] },
  { de: 'camino/al-techo', en: [-2.6171, 4, -2.1357] },
  { de: 'camino/a-la-canica', en: [-1.787, 1.8527, -0.3201] },
  { de: 'camino/a-la-lampara', en: [-0.2849, 3.99, 0.3623] },
] as const satisfies readonly { de: IdPieza; en: V3 }[];
/** El segundo choque es con la pared roja. Entre el ojo y ella la luz ya va teñida. */
const HASTA_LA_PARED = 2;

/** La ventana de `rayo_del_cuarto`, puesta a dos metros y pico del ojo para que quepa en el cuarto. */
export const VENTANA = { ancho: 6.9, alto: 4.3, lejos: 6, cerca: 2.2, columnas: 72, filas: 24 } as const;

/** Lo que queda al llegar a cada sitio, y lo que llega al ojo. Rojo, verde y azul. */
export const QUEDA = [
  [1, 1, 1],
  [1.5, 1.46, 1.4],
  [1.95, 0.35, 0.28],
  [2.92, 0.51, 0.39],
  [0.11, 0.02, 0.01],
] as const;
export const LLEGA = [1.81, 0.27, 0.09] as const;
type Tres = readonly [number, number, number];

export interface Estado {
  /** Cuántos rayos hay tendidos, y desde qué punta se empezó. */
  readonly tendidos: 0 | 1 | 2 | 3 | 4 | 5;
  readonly desde: 'el ojo' | 'la lámpara';
  /** Las cuentas, si se están llevando. */
  readonly queda: Tres | null;
  readonly llega: Tres | null;
  /** Si se ve el rojo en el suelo. */
  readonly tenido: boolean;
  readonly luces: readonly string[];
}

const NADA: Tres = [0, 0, 0];
/** Cuando se ha llegado a ese sitio, contando desde el ojo. */
const enElSitio = (cual: 1 | 2 | 3 | 4 | 5, luces: readonly string[]): Estado => ({
  tendidos: cual,
  desde: 'el ojo',
  queda: QUEDA[cual - 1] ?? NADA,
  llega: NADA,
  tenido: true,
  luces,
});
export const REPOSO: Estado = { ...enElSitio(5, []), llega: LLEGA };

const alReves = (tendidos: Estado['tendidos'], luces: readonly string[]): Estado => ({
  tendidos,
  desde: 'la lámpara',
  queda: null,
  llega: null,
  tenido: tendidos >= 4,
  luces,
});

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'del-ojo-a-la-lampara': [
    { ...enElSitio(1, ['letra', 'queda']), tendidos: 1 },
    enElSitio(1, ['rayo-1', 'suelo']),
    enElSitio(2, ['rayo-2', 'pared', 'queda']),
    enElSitio(3, ['rayo-3', 'techo', 'queda']),
    enElSitio(4, ['rayo-4', 'canica', 'queda']),
    enElSitio(5, ['rayo-5', 'lampara', 'queda']),
    { ...REPOSO, luces: ['llega'] },
  ],
  'como-va-la-luz': [
    alReves(0, ['lampara']),
    alReves(1, ['rayo-5', 'canica']),
    alReves(2, ['rayo-4', 'techo']),
    alReves(3, ['rayo-3', 'pared']),
    alReves(4, ['rayo-2', 'suelo']),
    alReves(5, ['rayo-1', 'ojo']),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

// — Las medidas ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Lo que mide un metro. */
const METRO = 2;
const aqui = ([x, y, z]: V3): V3 => [x * METRO, y * METRO, z * METRO];
const luzDe = ({ luces }: Estado, ...nombres: readonly string[]): number =>
  nombres.some((uno) => luces.includes(uno)) ? 1 : 0;
/** Lo que se inclina un letrero para mirar a quien lee. */
const DE_CARA = [38, 0, 0] as const satisfies V3;

/** Una caja del cuarto, dada por sus dos esquinas en metros. */
const entre = (
  id: string,
  pieza: IdPieza,
  [x0, y0, z0]: V3,
  [x1, y1, z1]: V3,
  material: Material,
  mas: Mas = {},
): Solido =>
  caja(
    id,
    pieza,
    aqui([(x0 + x1) / 2, y0, (z0 + z1) / 2]),
    [(x1 - x0) * METRO, (y1 - y0) * METRO, (z1 - z0) * METRO],
    material,
    mas,
  );

// — El cuarto —————————————————————————————————————————————————————————————————————————————————————————————————————

const GRUESO = 0.12;
/** Lo que se ha dejado de las paredes que tapaban, y dónde acaba lo que queda de la roja. */
const ZOCALO = 0.35;
const HASTA_AQUI = 0.1;

function cuarto(estado: Estado): readonly Solido[] {
  const { izquierda, derecha, techo, fondo, puerta } = CUARTO;
  const [suelo] = SITIOS;
  const claro = { tono: 0.3, turno: 0 } as const;
  const viga = { tono: 0.05, aparte: [0, 1.5, 0], turno: 0.4 } as const;
  const barra = (id: string, a: V3, b: V3): Solido => entre(id, 'cuarto/techo', a, b, 'carton', viga);
  return [
    entre(
      'suelo',
      'cuarto/suelo',
      [izquierda - GRUESO, -GRUESO, fondo - GRUESO],
      [derecha + GRUESO, 0, puerta],
      'carton',
      { ...claro, luz: 0.12 * luzDe(estado, 'suelo') },
    ),
    // El rojo que se ve en el suelo gris, y del que se pregunta de dónde sale.
    {
      id: 'suelo-tenido',
      pieza: 'cuarto/suelo',
      forma: 'cilindro',
      en: aqui([suelo.en[0], estado.tenido ? 0 : -GRUESO, suelo.en[2] + 0.35]),
      mide: estado.tenido ? [2.6, 0.03, 1.4] : [0.1, 0.02, 0.1],
      material: 'cobre',
      tono: 0.35,
      luz: estado.tenido ? 0.6 * luzDe(estado, 'suelo') : 0,
      turno: 0,
    },
    entre(
      'fondo',
      'cuarto',
      [izquierda, 0, fondo - GRUESO],
      [derecha + GRUESO, techo, fondo],
      'carton',
      claro,
    ),
    // Entera solo donde da el rayo. Hacia el ojo se queda en el zócalo, para que entre la luz del flexo.
    ...(
      [
        ['pared-roja', techo, fondo - GRUESO, HASTA_AQUI],
        ['pared-roja-zocalo', ZOCALO, HASTA_AQUI, puerta],
      ] as const
    ).map(([id, alto, z0, z1]) =>
      entre(id, 'cuarto/pared', [izquierda - GRUESO, 0, z0], [izquierda, alto, z1], 'cobre', {
        tono: 0.3,
        luz: 0.25 * luzDe(estado, 'pared'),
        aparte: [-1.2, 0, 0],
        turno: 0.2,
      }),
    ),
    // De la azul solo queda el zócalo, para ver lo de dentro.
    entre('pared-azul', 'cuarto', [derecha, 0, fondo], [derecha + GRUESO, ZOCALO, puerta], 'oxido', {
      tono: -0.6,
      turno: 0,
    }),
    entre(
      'techo',
      'cuarto/techo',
      [izquierda - GRUESO, techo, fondo - GRUESO],
      [derecha + GRUESO, techo + 0.1, fondo + 0.5],
      'carton',
      { ...viga, tono: 0.3, luz: 0.4 * luzDe(estado, 'techo') },
    ),
    barra('techo-izquierda', [izquierda - GRUESO, techo, fondo + 0.5], [izquierda, techo + 0.1, puerta]),
    barra('techo-derecha', [derecha, techo, fondo + 0.5], [derecha + GRUESO, techo + 0.1, puerta]),
    barra('techo-delante', [izquierda, techo, puerta - GRUESO], [derecha, techo + 0.1, puerta]),
    barra('techo-medio', [-0.05, techo, fondo + 0.5], [0.05, techo + 0.08, LAMPARA.z - LAMPARA.lado / 2]),
    entre(
      'poste',
      'cuarto',
      [derecha, ZOCALO, puerta - GRUESO],
      [derecha + GRUESO, techo, puerta],
      'carton',
      claro,
    ),
    entre(
      'lampara',
      'cuarto/lampara',
      [LAMPARA.x - LAMPARA.lado / 2, techo - 0.04, LAMPARA.z - LAMPARA.lado / 2],
      [LAMPARA.x + LAMPARA.lado / 2, techo + 0.06, LAMPARA.z + LAMPARA.lado / 2],
      'papel',
      { tono: 0.6, luz: 0.8 * luzDe(estado, 'lampara'), aparte: [0, 1.5, 0], turno: 0.4 },
    ),
    ...CANICAS.map(({ cual, x, material, tono }): Solido => ({
      id: `canica-${cual}`,
      pieza: cual === 'mate' ? 'cuarto/canica' : 'cuarto',
      forma: 'esfera',
      en: aqui([x, 0, 0]),
      mide: [2 * METRO, 2 * METRO, 2 * METRO],
      material,
      tono,
      luz: cual === 'mate' ? 0.5 * luzDe(estado, 'canica') : 0,
      turno: 0.1,
    })),
  ];
}

// — El ojo y la imagen ————————————————————————————————————————————————————————————————————————————————————————————

/** El primer rayo, en metros: por dónde pasa a esa distancia del ojo. */
export const porLaVentana = (lejos: number): V3 => {
  const [ex, ey, ez] = OJO;
  const [x, y, z] = SITIOS[0].en;
  const parte = lejos / (ez - z);
  return [ex + (x - ex) * parte, ey + (y - ey) * parte, ez - lejos];
};

function ojoEImagen(estado: Estado): readonly Solido[] {
  const [x, y, z] = OJO;
  const { ancho, alto, lejos, cerca } = VENTANA;
  const [w, h] = [(ancho * cerca) / lejos, (alto * cerca) / lejos];
  const plano = z - cerca;
  const pieza = 'imagen';
  const lado = 0.04;
  const marco = { turno: 0.3 } as const;
  const ojo = (id: string, atras: number, mide: number, material: Material, tono = 0): Solido => ({
    id,
    pieza: 'ojo',
    forma: 'esfera',
    en: aqui([x, y - mide / 2, z - atras]),
    mide: [mide * METRO, mide * METRO, mide * METRO],
    material,
    tono,
    luz: 0.6 * luzDe(estado, 'ojo'),
    turno: 0.2,
  });
  return [
    ojo('ojo', 0, 0.62, 'papel', 0.4),
    ojo('ojo-iris', 0.16, 0.42, 'laca', 0.5),
    ojo('ojo-pupila', 0.27, 0.24, 'resina'),
    caja('ojo-dice', 'ojo', aqui([x + 0.95, 0.24, z - 0.1]), [2.7, 0.12, 1.4], 'papel', {
      impresos: [letra('ojo', 1.1)],
      giro: DE_CARA,
      turno: 0.2,
    }),
    {
      id: 'ojo-pie',
      pieza: 'ojo',
      forma: 'cilindro',
      en: aqui([x, 0, z]),
      mide: [0.22, (y - 0.3) * METRO, 0.22],
      material: 'plastico',
      turno: 0.2,
    },
    ...([-1, 1] as const).flatMap((signo) => [
      entre(
        `imagen-${signo < 0 ? 'izquierda' : 'derecha'}`,
        pieza,
        [x + (signo * w) / 2 - lado, y - h / 2, plano - lado],
        [x + (signo * w) / 2 + lado, y + h / 2, plano + lado],
        'plastico',
        marco,
      ),
      entre(
        `imagen-${signo < 0 ? 'abajo' : 'arriba'}`,
        pieza,
        [x - w / 2, y + (signo * h) / 2 - lado, plano - lado],
        [x + w / 2, y + (signo * h) / 2 + lado, plano + lado],
        'plastico',
        marco,
      ),
    ]),
    // Una varilla cada doce columnas y otra cada seis filas. Todas no se verían.
    {
      ...entre(
        'imagen-columnas',
        pieza,
        [x - w / 2 + w / 6 - 0.008, y - h / 2, plano - 0.008],
        [x - w / 2 + w / 6 + 0.008, y + h / 2, plano + 0.008],
        'estaño',
        marco,
      ),
      copias: { cuantas: [5, 1, 1], paso: [(w / 6) * METRO, 0, 0] },
    },
    {
      ...entre(
        'imagen-filas',
        pieza,
        [x - w / 2, y - h / 2 + h / 4 - 0.008, plano - 0.008],
        [x + w / 2, y - h / 2 + h / 4 + 0.008, plano + 0.008],
        'estaño',
        marco,
      ),
      copias: { cuantas: [1, 3, 1], paso: [0, (h / 4) * METRO, 0] },
    },
    entre(
      'imagen-pie',
      pieza,
      [x - 0.03, 0, plano - 0.03],
      [x + 0.03, y - h / 2, plano + 0.03],
      'plastico',
      marco,
    ),
    ...[porLaVentana(cerca)].map(([lx, ly, lz]) =>
      entre(
        'imagen-letra',
        'imagen/letra',
        [lx - 0.075, ly - 0.075, lz - 0.02],
        [lx + 0.075, ly + 0.075, lz + 0.02],
        'cobre',
        { luz: luzDe(estado, 'letra'), minimo: 4, turno: 0.3 },
      ),
    ),
  ];
}

// — El camino —————————————————————————————————————————————————————————————————————————————————————————————————————

/**
 * En cada choque, en metros: dónde va su número, para que no tape el rayo, y dónde se apoyan las tres barritas con lo que
 * queda al llegar. En la pared se apoyan en una repisa.
 */
const JUNTO_A: readonly { readonly numero: V3; readonly barritas: V3 }[] = [
  // El suyo va delante de las canicas, al lado del rayo: junto al choque lo taparía la de vidrio.
  { numero: [-1.35, 0.3, 1.5], barritas: [-0.95, 0, -2.15] },
  { numero: [-3.35, 2.95, -0.35], barritas: [-3.42, 2.2, -0.95] },
  { numero: [-3.2, 4.15, -2.15], barritas: [-2.05, 4.1, -2.25] },
  { numero: [-1.25, 2.05, -0.35], barritas: [-2.2, 2, 0.05] },
  { numero: [0.85, 4.05, 0.75], barritas: [0.12, 4.06, 0.35] },
];

function camino(estado: Estado): readonly Solido[] {
  const { tendidos, desde } = estado;
  const delReves = desde === 'la lámpara';
  return SITIOS.flatMap(({ de, en }, i) => {
    const cual = i + 1;
    const antes = i === 0 ? OJO : (SITIOS[i - 1]?.en ?? OJO);
    const esta = delReves ? tendidos > SITIOS.length - cual : tendidos >= cual;
    const [sale, llega] = delReves ? [en, antes] : [antes, en];
    const luz = esta ? luzDe(estado, `rayo-${String(cual)}`) : 0;
    const alli = JUNTO_A[i]?.numero ?? en;
    // Mientras se mira la letra, el primero todavía va por la ventana, y el marco taparía su número.
    const conNumero = esta && !delReves && !estado.luces.includes('letra');
    return [
      ...flecha(
        `rayo-${String(cual)}`,
        de,
        aqui(sale),
        aqui(llega),
        { arco: 0, radio: 0.12, tendida: esta, material: cual <= HASTA_LA_PARED ? 'cobre' : 'estaño' },
        { luz, turno: 0.3 },
      ),
      caja(
        `rayo-${String(cual)}-numero`,
        de,
        aqui(conNumero ? alli : [alli[0], -GRUESO, alli[2]]),
        conNumero ? [1.2, 0.12, 1.2] : [0.1, 0.02, 0.1],
        'papel',
        {
          impresos: conNumero ? [letra(String(cual), 1.08)] : [],
          giro: conNumero ? DE_CARA : [0, 0, 0],
          luz,
          turno: 0.3,
        },
      ),
    ];
  });
}

const COLORES = [
  { color: 'rojo', material: 'cobre', tono: -0.1 },
  { color: 'verde', material: 'laca', tono: 0.6 },
  { color: 'azul', material: 'silicio', tono: 0.35 },
] as const satisfies readonly { color: string; material: Material; tono: number }[];

/** Lo que queda al llegar a cada sitio, en tres barritas. Así se ve dónde se pierden el verde y el azul. */
const barritas = (estado: Estado): readonly Solido[] =>
  JUNTO_A.flatMap(({ barritas: [x, y, z] }, i) => {
    const pieza = 'cuentas/queda';
    const esta = estado.desde === 'el ojo' && estado.tendidos > i;
    const luz = esta && estado.tendidos === i + 1 ? 0.6 * luzDe(estado, 'queda') : 0;
    const donde = (dx: number): V3 => aqui(esta ? [x + dx, y, z] : [x + dx, -GRUESO, z]);
    return [
      ...(i === 1 && esta
        ? [
            entre(
              'repisa',
              'cuarto/pared',
              [CUARTO.izquierda, y - 0.05, z - 0.25],
              [x + 0.36, y, z + 0.25],
              'carton',
              { turno: 0.2 },
            ),
          ]
        : []),
      ...COLORES.map(({ color, material, tono }, j) =>
        caja(
          `barrita-${String(i + 1)}-${color}`,
          pieza,
          donde((j - 1) * 0.2),
          esta ? [0.32, 0.06 + 0.7 * (QUEDA[i]?.[j] ?? 0), 0.32] : [0.05, 0.02, 0.05],
          material,
          { tono, luz, turno: 0.3 },
        ),
      ),
    ];
  });

// — Las cuentas ———————————————————————————————————————————————————————————————————————————————————————————————————

/** Lo que mide de alto una barra que vale 1. */
const UNO = 1.15;
/** A la derecha del cuarto, donde estaría la pared azul. */
const MESA = { x: 12.3, z: 6, ancho: 8.6, fondo: 15.4 } as const;

/** Una cuenta: tres barras y, delante de cada una, su número. Si no se lleva, está en blanco. */
function cuenta(estado: Estado, cual: 'queda' | 'llega', z: number): readonly Solido[] {
  const pieza: IdPieza = `cuentas/${cual}`;
  const luz = luzDe(estado, cual);
  const valores = estado[cual];
  const escrito = (vale: number): string => (vale === 0 ? '0' : vale.toFixed(2).replace('.', ','));
  return [
    caja(`${cual}-dice`, pieza, [MESA.x, 0.78, z + 2.5], [7.7, 0.14, 1.5], 'papel', {
      impresos: [letra(cual, 1.1)],
      giro: DE_CARA,
      luz,
      turno: 0.2,
    }),
    ...COLORES.flatMap(({ color, material, tono }, i) => {
      const x = MESA.x + (i - 1) * 2.65;
      const vale = valores?.[i] ?? 0;
      return [
        caja(`${cual}-${color}`, pieza, [x, 0.25, z - 1.7], [1.7, 0.12 + UNO * vale, 1.2], material, {
          tono,
          luz: vale === 0 ? 0 : 0.5 * luz,
          turno: 0.2,
        }),
        caja(
          `${cual}-${color}-vale`,
          pieza,
          [x, 0.72, z + 0.3],
          [2.5, 0.14, 1.4],
          valores ? 'papel' : 'carton',
          {
            impresos: valores ? [letra(escrito(vale), 0.92)] : [],
            giro: DE_CARA,
            luz: valores ? luz : 0,
            turno: 0.2,
          },
        ),
      ];
    }),
  ];
}

const cuentas = (estado: Estado): readonly Solido[] => [
  caja('cuentas-mesa', 'cuentas', [MESA.x, 0, MESA.z], [MESA.ancho, 0.25, MESA.fondo], 'plastico', {
    tono: 0.35,
    turno: 0,
  }),
  // Delante, la que cambia en cada paso.
  ...cuenta(estado, 'queda', 9.6),
  ...cuenta(estado, 'llega', 2),
];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...cuarto(estado),
  ...ojoEImagen(estado),
  ...camino(estado),
  ...barritas(estado),
  ...cuentas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: 18, altura: 42 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1 / METRO,
  pose: POSE,
  solidos: solidosDe(estado),
});
