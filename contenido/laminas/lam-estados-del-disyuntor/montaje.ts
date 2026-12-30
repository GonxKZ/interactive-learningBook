/**
 * Un interruptor de cuchilla, como los de los cuadros antiguos. El cable viene de quien llama y sigue hasta el servicio, y
 * la palanca tiene tres posiciones. Delante está lo que se cuenta en cada una, con su mismo color: los fallos, la pausa y
 * las que salen bien. Sin disyuntor queda el mismo cable, con todo lo que cuenta en cartón, y las llamadas se amontonan.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Posicion = 'cerrado' | 'medio-abierto' | 'abierto';

export interface Estado {
  readonly luces: readonly string[];
  readonly posicion: Posicion;
  readonly fallos: number;
  /** Cuánto ha pasado de la pausa, de 0 a 1. */
  readonly pausa: number;
  readonly bien: number;
  /** Por dónde van las llamadas: 0 es quien llama y 1, el servicio. */
  readonly llamadas: readonly number[];
  /** Los errores que ha recibido quien llama. Se enseñan dos como mucho. */
  readonly errores: number;
  readonly contesta: boolean;
  /** Cuántas pruebas tienen que salir bien, si no basta con una. */
  readonly bastan?: 2;
  /** El cable va directo: nadie cuenta nada. */
  readonly sinDisyuntor?: boolean;
  /** El cable, partido entre el disyuntor y el servicio. */
  readonly corte?: boolean;
  /** Las compras que quien llama se guarda para cobrarlas luego. */
  readonly porCobrar?: number;
}

const PASAN = [0.08, 0.2, 0.32, 0.8, 0.92] as const;
const CERRADO: Estado = {
  luces: ['cerrado'],
  posicion: 'cerrado',
  fallos: 0,
  pausa: 0,
  bien: 0,
  llamadas: PASAN,
  errores: 0,
  contesta: true,
};
const ABIERTO: Estado = {
  ...CERRADO,
  luces: ['abierto'],
  posicion: 'abierto',
  fallos: 5,
  llamadas: [0.2],
  errores: 1,
  contesta: false,
};
const A_MEDIAS: Estado = {
  ...ABIERTO,
  luces: ['medio-abierto'],
  posicion: 'medio-abierto',
  pausa: 1,
  llamadas: [0.86],
};

/** Con veinte llamadas por segundo y medio segundo de plazo, las diez que hay esperando en cada momento. */
const PARADAS = Array.from({ length: 10 }, (_, i) => 0.97 - i * 0.041);
const SIN_DISYUNTOR: Estado = { ...CERRADO, contesta: false, sinDisyuntor: true };
/** Las cinco que llegan juntas cuando se cumple la pausa. */
const A_LA_VEZ = [0.245, 0.19, 0.135, 0.08, 0.025] as const;
const DOS_PRUEBAS: Estado = { ...A_MEDIAS, bastan: 2, bien: 1, contesta: true };
/** Hasta dónde llega una llamada si el cable está partido. */
const HASTA_EL_CORTE = 0.68;

export const REPOSO: Estado = { ...CERRADO, luces: [], fallos: 2 };

export const estadoDelPaso = pasosDe<Estado>({
  vuelve: [
    CERRADO,
    { ...CERRADO, fallos: 3, llamadas: [0.92], contesta: false, luces: ['cerrado/fallos'] },
    { ...ABIERTO, pausa: 0.35, errores: 2 },
    { ...A_MEDIAS, contesta: true },
    { ...CERRADO, bien: 1 },
  ],
  recae: [
    { ...ABIERTO, pausa: 1, llamadas: [], errores: 0, luces: ['abierto/pausa'] },
    { ...A_MEDIAS, errores: 0 },
    { ...A_MEDIAS, errores: 0, llamadas: [0.97], luces: ['servicio'] },
    { ...ABIERTO, pausa: 0.04, llamadas: [0.08] },
  ],
  'sin-disyuntor': [
    { ...SIN_DISYUNTOR, llamadas: PARADAS.slice(0, 3), luces: ['servicio'] },
    { ...SIN_DISYUNTOR, llamadas: PARADAS, luces: ['quien-llama'] },
  ],
  'falla-a-ratos': [
    { ...CERRADO, contesta: false, fallos: 1, errores: 1, llamadas: [0.92], luces: ['cerrado/fallos'] },
    { ...CERRADO, luces: ['cerrado/fallos'] },
    { ...CERRADO, contesta: false, fallos: 2, errores: 2, llamadas: [0.92], luces: ['cerrado/fallos'] },
    { ...CERRADO, luces: ['cerrado/fallos'] },
  ],
  'tarjeta-caducada': [
    { ...CERRADO, llamadas: [0.97], luces: ['servicio'] },
    { ...CERRADO, llamadas: [], fallos: 1, errores: 1, luces: ['cerrado/fallos'] },
    { ...ABIERTO, contesta: true, errores: 2 },
  ],
  'cinco-son-quince': [
    { ...CERRADO, contesta: false, llamadas: PARADAS, luces: ['quien-llama'] },
    { ...ABIERTO, llamadas: PARADAS, errores: 2, luces: ['cerrado/umbral'] },
  ],
  'se-corta-la-red': [
    { ...CERRADO, corte: true, llamadas: [0.2, HASTA_EL_CORTE], luces: ['servicio'] },
    { ...CERRADO, corte: true, fallos: 3, errores: 2, llamadas: [HASTA_EL_CORTE], luces: ['cerrado/fallos'] },
    { ...ABIERTO, corte: true, contesta: true, errores: 2 },
  ],
  'vuelve-antes': [
    { ...ABIERTO, contesta: true, pausa: 0.2, luces: ['servicio'] },
    { ...ABIERTO, contesta: true, pausa: 0.97, errores: 2, luces: ['abierto/pausa'] },
  ],
  'todos-a-la-vez': [
    { ...A_MEDIAS, contesta: true, errores: 0, llamadas: A_LA_VEZ, luces: ['quien-llama'] },
    { ...A_MEDIAS, contesta: true, errores: 0, llamadas: PARADAS.slice(0, 5) },
    { ...A_MEDIAS, contesta: true, errores: 2 },
  ],
  'golpe-de-suerte': [
    { ...DOS_PRUEBAS, luces: ['medio-abierto/exitos'] },
    { ...DOS_PRUEBAS, contesta: false, llamadas: [0.97], luces: ['servicio'] },
    { ...ABIERTO, bastan: 2, pausa: 0.04, llamadas: [0.08] },
  ],
  'a-la-cola': [
    { ...ABIERTO, porCobrar: 1, luces: ['quien-llama'] },
    { ...ABIERTO, pausa: 0.6, porCobrar: 3, luces: ['quien-llama'] },
    { ...CERRADO, bien: 1, porCobrar: 1, luces: ['quien-llama'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const CUERPO = 1.45;
const LARGO = 8.4;
const BASE = { x: [-9.4, 10.6], z: -0.6, fondo: 4.4, alto: 0.8 } as const;
/** El eje de la palanca, y a qué altura va el cable. */
const EJE = { x: -6.6, y: 1.9 } as const;
const CONTACTO = EJE.x + LARGO - 0.7;
const LADO = { quien: { x: -17.6, ancho: 9 }, servicio: { x: 17.6, ancho: 9 } } as const;

interface Sitio {
  readonly nombre: string;
  readonly grados: number;
  /** Dónde va su letrero, medido desde el eje. */
  readonly letrero: readonly [x: number, y: number];
  readonly ancho: number;
  readonly material: Material;
  readonly tono: number;
}
const POSICIONES: Readonly<Record<Posicion, Sitio>> = {
  cerrado: { nombre: 'cerrado', grados: 0, letrero: [12.2, 1.5], ancho: 6.6, material: 'laca', tono: -0.3 },
  'medio-abierto': {
    nombre: 'medio abierto',
    grados: 45,
    letrero: [12.4, 6.1],
    ancho: 10.6,
    material: 'oro',
    tono: 0.25,
  },
  abierto: { nombre: 'abierto', grados: 90, letrero: [0, 9.6], ancho: 6.6, material: 'cobre', tono: 0.3 },
};
const LAS_TRES = ['cerrado', 'medio-abierto', 'abierto'] as const;

/** El color de una posición. Lo que no está puesto se queda en cartón. */
const colorDe = (cual: Posicion, { sinDisyuntor }: Estado): Pick<Sitio, 'material' | 'tono'> =>
  sinDisyuntor === true ? { material: 'carton', tono: -0.3 } : POSICIONES[cual];

const medio = ([a, b]: readonly [number, number]): number => (a + b) / 2;
const mide = ([a, b]: readonly [number, number]): number => b - a;
const luzDe = ({ luces }: Estado, pieza: string): number => (luces.includes(pieza) ? 1 : 0);
const deInterfaz = (texto: string, cuerpo: number, en: Impreso['en'] = [0, 0]): Impreso =>
  letra(texto, cuerpo, en, { letra: 'interfaz' });
const enRadianes = (grados: number): number => (grados * Math.PI) / 180;
/** Un punto del plano de la palanca, a esa distancia del eje y con esa inclinación. */
const alrededor = (radio: number, grados: number, z: number): V3 => [
  EJE.x + radio * Math.cos(enRadianes(grados)),
  EJE.y + radio * Math.sin(enRadianes(grados)),
  z,
];

const DE_LA_PALANCA = { aparte: [0, 1.6, 1], turno: 0.4 } as const;

/** La base, el arco con sus tres letreros y las mordazas donde encaja la palanca. */
function interruptor(estado: Estado): readonly Solido[] {
  const arco = { dentro: LARGO + 0.5, fuera: LARGO + 1.1 } as const;
  const curva = (radio: number, desde: number, hasta: number): readonly (readonly [number, number])[] =>
    Array.from({ length: 25 }, (_, i) => {
      const angulo = enRadianes(desde + ((hasta - desde) * i) / 24);
      return [radio * Math.cos(angulo), -radio * Math.sin(angulo)] as const;
    });
  const mordaza = (id: string, x: number): readonly Solido[] =>
    [-1, 1].map((lado) =>
      caja(`${id}-${String(lado)}`, null, [x, BASE.alto, lado * 0.75], [1.5, 1.8, 0.35], 'cobre', {
        tono: -0.2,
      }),
    );
  return [
    caja('base', null, [medio(BASE.x), 0, BASE.z], [mide(BASE.x), BASE.alto, BASE.fondo], 'oxido', {
      tono: -0.4,
    }),
    {
      id: 'arco',
      forma: 'hoja',
      en: [EJE.x, EJE.y, -1.7],
      giro: [90, 0, 0],
      hoja: { contorno: [...curva(arco.fuera, 90, 4), ...curva(arco.dentro, 4, 90)] },
      grosor: 0.2,
      material: 'papel',
      tono: -0.2,
    },
    ...mordaza('eje', EJE.x),
    ...mordaza('contacto', CONTACTO),
    // El color va en el marco y el nombre, en papel: así la letra se lee igual en los tres, les dé la luz como les dé.
    ...LAS_TRES.flatMap((cual) => {
      const { nombre, letrero, ancho } = POSICIONES[cual];
      const { material, tono } = colorDe(cual, estado);
      const [x, y] = [EJE.x + letrero[0], EJE.y + letrero[1]];
      const comun = { giro: [66, 0, 0], aparte: [0, 0.8, 0], turno: 0.3 } as const;
      return [
        caja(`marco-${cual}`, cual, [x, y - 0.12, -1.5], [ancho + 0.7, 0.25, 2.9], material, {
          ...comun,
          tono,
        }),
        caja(`letrero-${cual}`, cual, [x, y, -1.4], [ancho, 0.3, 2.2], 'papel', {
          ...comun,
          luz: luzDe(estado, cual),
          impresos: [deInterfaz(nombre, CUERPO)],
        }),
      ];
    }),
  ];
}

/** La palanca, y su sombra de papel en las otras dos posiciones. */
function palanca(estado: Estado): readonly Solido[] {
  const { posicion } = estado;
  const { grados } = POSICIONES[posicion];
  const luz = luzDe(estado, posicion);
  const giro: V3 = [0, 0, grados];
  const mango = alrededor(LARGO - 0.4, grados, 0);
  return [
    ...LAS_TRES.filter((otra) => otra !== posicion).map((otra) =>
      caja(
        `sombra-${otra}`,
        otra,
        alrededor(LARGO / 2, POSICIONES[otra].grados, -1.2),
        [LARGO, 0.5, 0.12],
        'papel',
        { giro: [0, 0, POSICIONES[otra].grados], tono: -0.3 },
      ),
    ),
    caja('palanca', posicion, alrededor(LARGO / 2, grados, 0), [LARGO + 0.6, 0.6, 0.7], 'cobre', {
      ...DE_LA_PALANCA,
      giro,
      luz,
    }),
    {
      id: 'mango',
      pieza: posicion,
      forma: 'cilindro',
      en: mango,
      mide: [0.8, 3, 0.8],
      giro: [90, 0, 0],
      material: 'resina',
      luz,
      ...DE_LA_PALANCA,
    },
    // A medias no llega a tocar: solo hay un hilo, y por él pasan unas pocas.
    ...(posicion === 'medio-abierto'
      ? [
          {
            id: 'hilo-de-las-pocas',
            pieza: 'medio-abierto',
            forma: 'hilo',
            en: alrededor(LARGO, grados, 0),
            hasta: [CONTACTO, EJE.y + 0.4, 0],
            radio: 0.12,
            arco: 0.4,
            material: 'cobre',
            luz: 1,
          } as const,
        ]
      : []),
  ];
}

const borde = (lado: keyof typeof LADO): number =>
  LADO[lado].x + (lado === 'quien' ? 1 : -1) * (LADO[lado].ancho / 2);
/** En qué punto del cable está quien lleva hecha esa parte del camino. */
const enElCable = (parte: number): number => borde('quien') + parte * (borde('servicio') - borde('quien'));

/** Las hebras que se abren en cada punta de un cable partido. */
const puntaRota = (id: string, x: number, hacia: 1 | -1): readonly Solido[] =>
  (
    [
      [0.9, 0.5, -0.5],
      [1.1, -0.2, 0.1],
      [0.8, 0.3, 0.6],
    ] as const
  ).map(([largo, y, z], i): Solido => ({
    id: `${id}-${String(i)}`,
    forma: 'hilo',
    en: [x, EJE.y - 0.35, 0],
    hasta: [x + hacia * largo, EJE.y - 0.35 + y, z],
    radio: 0.1,
    arco: 0.1,
    material: 'cobre',
  }));

function cable(estado: Estado): readonly Solido[] {
  const tramo = (id: string, desde: number, hasta: number): Solido => ({
    id,
    forma: 'cilindro',
    en: [desde, EJE.y - 0.35, 0],
    mide: [0.5, hasta - desde, 0.5],
    giro: [0, 0, -90],
    material: 'cobre',
    tono: -0.2,
  });
  return [
    tramo('cable-de-quien-llama', borde('quien'), EJE.x),
    ...(estado.corte === true
      ? [
          tramo('cable-del-servicio', CONTACTO, enElCable(HASTA_EL_CORTE) + 0.8),
          ...puntaRota('punta-de-aqui', enElCable(HASTA_EL_CORTE) + 0.8, 1),
          tramo('cable-del-otro-lado', enElCable(HASTA_EL_CORTE) + 4, borde('servicio')),
          ...puntaRota('punta-de-alla', enElCable(HASTA_EL_CORTE) + 4, -1),
        ]
      : [tramo('cable-del-servicio', CONTACTO, borde('servicio'))]),
    ...estado.llamadas.map((parte, i): Solido => ({
      id: `llamada-${String(i)}`,
      pieza: 'quien-llama',
      forma: 'esfera',
      // Cuando son muchas no caben en fila.
      en: [enElCable(parte), EJE.y - 0.1, estado.llamadas.length > 5 ? (i % 2 === 0 ? 0.6 : -0.6) : 0],
      mide: [1.3, 1.3, 1.3],
      material: 'papel',
      luz: estado.luces.length === 0 ? 0 : 0.6,
    })),
  ];
}

/** Lo que hace la tienda mientras no puede cobrar: guardarse las compras. Solo está en el caso que lo cuenta. */
function bandeja(estado: Estado): readonly Solido[] {
  const { porCobrar } = estado;
  if (porCobrar === undefined) return [];
  const [x, z, luz] = [LADO.quien.x, -6.4, luzDe(estado, 'quien-llama')];
  return [
    caja('bandeja', 'quien-llama', [x, 0, z], [LADO.quien.ancho, 0.4, 4.4], 'resina'),
    caja('nombre-de-la-bandeja', 'quien-llama', [x, 0.4, z - 1], [8, 0.3, 1.8], 'papel', {
      luz,
      impresos: [deInterfaz('por cobrar', CUERPO)],
    }),
    ...[0, 1, 2].map((i) => {
      const esta = i < porCobrar;
      return caja(
        `por-cobrar-${String(i)}`,
        'quien-llama',
        [x + (i - 1) * 2.7, 0.4, z + 1],
        [2.4, esta ? 0.6 : 0.05, 1.7],
        esta ? 'aluminio' : 'papel',
        { tono: esta ? 0 : -0.3, luz: esta ? luz : 0 },
      );
    }),
  ];
}

function losDosLados(estado: Estado): readonly Solido[] {
  const { errores, contesta } = estado;
  const { quien, servicio } = LADO;
  const [luzDeQuien, luzDelServicio] = [luzDe(estado, 'quien-llama'), luzDe(estado, 'servicio')];
  return [
    caja('quien-llama', 'quien-llama', [quien.x, 0, -0.6], [quien.ancho, 2.6, 6.4], 'papel', {
      luz: luzDeQuien,
      tono: -0.08,
      impresos: [deInterfaz('quien llama', CUERPO, [0, -1.8])],
    }),
    ...[0, 1].map((i) => {
      const esta = i < errores;
      return caja(
        `error-${String(i)}`,
        'quien-llama',
        [quien.x + (i - 0.5) * 4.3, 2.6, 0.9],
        [4, esta ? 0.5 : 0.04, 2],
        esta ? 'cobre' : 'papel',
        {
          tono: esta ? 0.3 : -0.3,
          impresos: esta ? [letra('error', 1.4)] : [],
        },
      );
    }),
    ...bandeja(estado),
    caja(
      'servicio',
      'servicio',
      [servicio.x, 0, -0.6],
      [servicio.ancho, contesta ? 2.6 : 1.1, 6.4],
      contesta ? 'aluminio' : 'resina',
      {
        luz: luzDelServicio,
        impresos: [
          deInterfaz('pagos', CUERPO, [0, contesta ? -1.8 : -1]),
          ...(contesta ? [] : [deInterfaz('no contesta', CUERPO, [0, 1])]),
        ],
      },
    ),
    ...(contesta
      ? [-1, 0, 1].map((i) =>
          caja(`caja-${String(i)}`, 'servicio', [servicio.x + i * 2.5, 2.6, 0.9], [2, 0.5, 2.4], 'papel', {
            luz: luzDelServicio,
          }),
        )
      : []),
  ];
}

const FILA_DE_DELANTE = 6.6;
const FONDO_DE_DELANTE = 5.4;
const CAJETIN = { cerrado: [-19, -5], abierto: [-4.3, 8], 'medio-abierto': [8.7, 19] } as const;
const DE_LO_QUE_CUENTA = { aparte: [0, 1.1, 0.4], turno: 0.6 } as const;
/** Los fallos con los que se abre en el ejemplo de Fowler. */
const UMBRAL = 5;
/** Y las que le bastan que salgan bien para volver a cerrarse. Hay quien pide más. */
const BASTAN = 1;

/** Un cajetín del color de su posición, con el nombre de lo que lleva. */
const cajetin = (
  cual: Posicion,
  pieza: string,
  nombre: string,
  ancho: number,
  luz: number,
  estado: Estado,
): readonly Solido[] => {
  const x = CAJETIN[cual];
  const { material, tono } = colorDe(cual, estado);
  return [
    caja(
      `cajetin-${cual}`,
      pieza,
      [medio(x), 0, FILA_DE_DELANTE],
      [mide(x), 0.4, FONDO_DE_DELANTE],
      material,
      { tono },
    ),
    caja(
      `nombre-${cual}`,
      pieza,
      [x[0] + 0.4 + ancho / 2, 0.4, FILA_DE_DELANTE - 1.45],
      [ancho, 0.7, 1.9],
      'papel',
      {
        ...DE_LO_QUE_CUENTA,
        luz,
        impresos: [deInterfaz(nombre, CUERPO)],
      },
    ),
  ];
};

function cuentas(estado: Estado): readonly Solido[] {
  const { fallos, pausa, bien, bastan = BASTAN, sinDisyuntor = false } = estado;
  const [luzDeFallos, luzDelUmbral, luzDeLaPausa, luzDeLasBuenas] = [
    'cerrado/fallos',
    'cerrado/umbral',
    'abierto/pausa',
    'medio-abierto/exitos',
  ].map((pieza) => luzDe(estado, pieza));
  const [izquierda] = CAJETIN.cerrado;
  const casilla = { ancho: 2.2, paso: 2.45 } as const;
  const deLaCasilla = (i: number): number => izquierda + 0.4 + casilla.ancho / 2 + i * casilla.paso;
  const enZ = FILA_DE_DELANTE + 1.05;
  const reloj = { x: CAJETIN.abierto[1] - 2.85, z: FILA_DE_DELANTE, radio: 2.35 } as const;
  const vueltas = Math.max(pausa, 0.001) * 359.9;
  // La casilla, la valla y su número, centrados debajo del nombre.
  const buena = medio(CAJETIN['medio-abierto']) - 2 + ((bastan - 1) * casilla.paso) / 2;
  /** Una valla de oro con su número: al llegar ahí se cambia de posición. */
  const valla = (
    id: string,
    pieza: string,
    cuantos: number,
    {
      en,
      hoja: [alto, fondo],
      numero,
      luz,
    }: {
      readonly en: V3;
      readonly hoja: readonly [alto: number, fondo: number];
      readonly numero: V3;
      readonly luz: number;
    },
  ): readonly Solido[] => {
    const comun = { tono: sinDisyuntor ? -0.3 : 0.25, luz, ...DE_LO_QUE_CUENTA } as const;
    const material = sinDisyuntor ? 'carton' : 'oro';
    return [
      caja(id, pieza, en, [0.35, alto, fondo], material, comun),
      caja(`nombre-de-${id}`, pieza, numero, [2.4, 0.5, 1.9], material, {
        ...comun,
        impresos: [letra(String(cuantos), CUERPO)],
      }),
    ];
  };
  return [
    ...cajetin('cerrado', 'cerrado/fallos', 'fallos', 6, luzDeFallos ?? 0, estado),
    ...Array.from({ length: UMBRAL }, (_, i) => {
      const esta = i < fallos;
      return caja(
        `fallo-${String(i)}`,
        'cerrado/fallos',
        [deLaCasilla(i), 0.4, enZ],
        [casilla.ancho, esta ? 0.7 : 0.08, 2.4],
        esta ? 'cobre' : 'papel',
        { ...DE_LO_QUE_CUENTA, tono: esta ? 0.3 : -0.2, luz: esta ? (luzDeFallos ?? 0) : 0 },
      );
    }),
    ...valla('umbral', 'cerrado/umbral', UMBRAL, {
      en: [deLaCasilla(UMBRAL - 1) + casilla.paso / 2 + 0.3, 0.4, FILA_DE_DELANTE],
      hoja: [2, FONDO_DE_DELANTE - 0.4],
      numero: [deLaCasilla(UMBRAL - 1) - 0.2, 0.4, FILA_DE_DELANTE - 1.45],
      luz: luzDelUmbral ?? 0,
    }),

    ...cajetin('abierto', 'abierto/pausa', 'pausa', 5.4, luzDeLaPausa ?? 0, estado),
    caja('treinta', 'abierto/pausa', [CAJETIN.abierto[0] + 3.1, 0.4, enZ], [5.4, 0.15, 1.9], 'papel', {
      ...DE_LO_QUE_CUENTA,
      luz: luzDeLaPausa ?? 0,
      impresos: [letra('30 s', CUERPO)],
    }),
    {
      id: 'esfera',
      pieza: 'abierto/pausa',
      forma: 'cilindro',
      en: [reloj.x, 0.4, reloj.z],
      mide: [reloj.radio * 2, 0.5, reloj.radio * 2],
      material: 'papel',
      ...DE_LO_QUE_CUENTA,
    },
    {
      id: 'lo-que-ha-pasado',
      pieza: 'abierto/pausa',
      forma: 'hoja',
      en: [reloj.x, 0.9, reloj.z],
      hoja: {
        contorno: [
          [0, 0],
          ...Array.from({ length: 41 }, (_, i) => {
            const angulo = enRadianes((vueltas * i) / 40);
            const radio = reloj.radio - 0.35;
            return [radio * Math.sin(angulo), -radio * Math.cos(angulo)] as const;
          }),
        ],
      },
      grosor: 0.12,
      material: 'cobre',
      tono: 0.3,
      luz: luzDeLaPausa ?? 0,
      ...DE_LO_QUE_CUENTA,
    },
    caja(
      'aguja',
      'abierto/pausa',
      [reloj.x + Math.sin(enRadianes(vueltas)) * 0.95, 1.02, reloj.z - Math.cos(enRadianes(vueltas)) * 0.95],
      [0.28, 0.2, 2.1],
      'resina',
      { giro: [0, -vueltas, 0], ...DE_LO_QUE_CUENTA },
    ),

    ...cajetin('medio-abierto', 'medio-abierto/exitos', 'salen bien', 9, luzDeLasBuenas ?? 0, estado),
    ...Array.from({ length: bastan }, (_, i) => {
      const esta = i < bien;
      return caja(
        `buena-${String(i)}`,
        'medio-abierto/exitos',
        [buena - (bastan - 1 - i) * casilla.paso, 0.4, enZ],
        [casilla.ancho, esta ? 0.7 : 0.08, 2.4],
        esta ? 'laca' : 'papel',
        { ...DE_LO_QUE_CUENTA, tono: esta ? 0.3 : -0.2, luz: luzDeLasBuenas ?? 0 },
      );
    }),
    ...valla('las-que-bastan', 'medio-abierto/exitos', bastan, {
      en: [buena + casilla.ancho / 2 + 0.45, 0.4, enZ],
      hoja: [0.9, 2.4],
      numero: [buena + casilla.ancho / 2 + 2.15, 0.4, enZ],
      luz: luzDeLasBuenas ?? 0,
    }),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...interruptor(estado),
  ...palanca(estado),
  ...cable(estado),
  ...losDosLados(estado),
  ...cuentas(estado),
];

const MIRAR = { grados: -8, altura: 46 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
