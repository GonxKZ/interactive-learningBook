/**
 * Tres bandejas: al fondo, el núcleo; delante, el programa; en medio, la memoria que ven los dos. Cada anillo es un
 * reloj con sus huecos alrededor y dos agujas, la cabeza y la cola. Las de cobre las mueve el programa y las verdes, el
 * núcleo, y la cuenta de cada una está en el borde del que la mueve. Con las dos agujas juntas, el anillo está vacío.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Quién está haciendo algo en este paso, y dónde. */
type Gesto =
  | 'va-a-escribir'
  | 'escribe-el-encargo'
  | 'escribe-la-etiqueta'
  | 'apunta-el-indice'
  | 'mueve-la-cola-de-envio'
  | 'entra'
  | 'recoge'
  | 'mueve-la-cabeza-de-envio'
  | 'llena-el-bufer'
  | 'responde'
  | 'mueve-la-cola-de-terminacion'
  | 'mueve-la-cabeza-de-terminacion'
  | 'guarda-la-que-no-cabe'
  | 'levanta-la-bandera'
  | 'pasa-la-guardada';

export interface Estado {
  /** Lo que ha pasado por cada anillo desde que se creó. */
  readonly envio: { readonly cabeza: number; readonly cola: number };
  readonly terminacion: { readonly cabeza: number; readonly cola: number };
  /** Los índices que hay escritos en los huecos de envío, desde el 0. */
  readonly indices: number;
  readonly encargo: readonly [string, string];
  /** Lo que el programa quiere pedir y todavía no ha escrito en la entrada. */
  readonly porEscribir: readonly [string, string] | null;
  readonly etiqueta: string;
  readonly operacion: readonly [string, string] | null;
  /** El hueco de terminación que se mira de cerca, y lo que lleva escrito: la etiqueta y los bytes leídos. */
  readonly respuesta: readonly [string, string, string];
  /** En qué búfer han caído los bytes. */
  readonly lleno: 'A' | 'B' | null;
  readonly sobrante: boolean;
  readonly bandera: boolean;
  /** Si hay un hilo del núcleo mirando la cola. Con él no hace falta entrar. */
  readonly vigila: boolean;
  readonly gesto: Gesto | null;
}

const NADA = '';
const RECIEN_CREADO: Estado = {
  envio: { cabeza: 0, cola: 0 },
  terminacion: { cabeza: 0, cola: 0 },
  indices: 0,
  encargo: [NADA, NADA],
  porEscribir: null,
  etiqueta: NADA,
  operacion: null,
  respuesta: [NADA, NADA, NADA],
  lleno: null,
  sobrante: false,
  bandera: false,
  vigila: false,
  gesto: null,
};
const LEER = ['leer', 'en A'] as const;

export const REPOSO: Estado = {
  ...RECIEN_CREADO,
  envio: { cabeza: 8, cola: 11 },
  terminacion: { cabeza: 4, cola: 7 },
  indices: 8,
  encargo: LEER,
  etiqueta: '2019',
  operacion: ['leer', 'en B'],
  respuesta: ['hueco 4', '2015', '4096 B'],
  vigila: true,
};

/** Cada paso es el anterior con algo cambiado. */
const encadenados = (primero: Estado, cambios: readonly Partial<Estado>[]): readonly Estado[] =>
  cambios.reduce<readonly Estado[]>(
    (hechos, cambio) => [...hechos, { ...(hechos.at(-1) ?? primero), ...cambio }],
    [],
  );

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'una-lectura': encadenados(RECIEN_CREADO, [
    { encargo: LEER, gesto: 'escribe-el-encargo' },
    { etiqueta: '2019', gesto: 'escribe-la-etiqueta' },
    { indices: 1, gesto: 'apunta-el-indice' },
    { envio: { cabeza: 0, cola: 1 }, gesto: 'mueve-la-cola-de-envio' },
    { gesto: 'entra' },
    { operacion: LEER, gesto: 'recoge' },
    { envio: { cabeza: 1, cola: 1 }, gesto: 'mueve-la-cabeza-de-envio' },
    { lleno: 'A', gesto: 'llena-el-bufer' },
    { operacion: null, respuesta: ['hueco 0', '2019', '4096 B'], gesto: 'responde' },
    { terminacion: { cabeza: 0, cola: 1 }, gesto: 'mueve-la-cola-de-terminacion' },
    { terminacion: { cabeza: 1, cola: 1 }, gesto: 'mueve-la-cabeza-de-terminacion' },
  ]),
  // «Leer en A» se queda en el programa hasta el final, al lado de lo que ha pasado por no haberlo escrito.
  'media-peticion': encadenados({ ...RECIEN_CREADO, porEscribir: LEER, etiqueta: '2019', indices: 1 }, [
    { encargo: ['leer', 'en B'], gesto: 'va-a-escribir' },
    { envio: { cabeza: 0, cola: 1 }, gesto: 'mueve-la-cola-de-envio' },
    { operacion: ['leer', 'en B'], gesto: 'recoge' },
    { lleno: 'B', gesto: 'llena-el-bufer' },
  ]),
  'mas-respuestas-que-huecos': encadenados(
    {
      ...RECIEN_CREADO,
      encargo: LEER,
      etiqueta: '16',
      indices: 8,
      lleno: 'B',
      respuesta: ['hueco 0', '0', '4096 B'],
    },
    [
      {
        envio: { cabeza: 17, cola: 17 },
        terminacion: { cabeza: 0, cola: 12 },
        operacion: ['5', 'más'],
        gesto: 'mueve-la-cola-de-envio',
      },
      { terminacion: { cabeza: 0, cola: 16 }, operacion: ['1', 'más'], gesto: 'responde' },
      { operacion: null, sobrante: true, lleno: 'A', gesto: 'guarda-la-que-no-cabe' },
      { bandera: true, gesto: 'levanta-la-bandera' },
      { terminacion: { cabeza: 16, cola: 16 }, gesto: 'mueve-la-cabeza-de-terminacion' },
      {
        terminacion: { cabeza: 16, cola: 17 },
        respuesta: ['hueco 0', '16', '4096 B'],
        sobrante: false,
        bandera: false,
        gesto: 'pasa-la-guardada',
      },
    ],
  ),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const DEL_PROGRAMA: Material = 'cobre';
const DEL_NUCLEO: Material = 'laca';
/** De un borde a otro de las tres bandejas. */
const LARGO = 46;
/** Lo que miden de delante atrás, y dónde está el centro de cada una. */
const FONDO = 4.6;
const PROGRAMA = 10.3;
const NUCLEO = -11;
const MEMORIA = { centro: -0.2, fondo: 15.4 };
/** Al separarse, cada bandeja se va hacia su lado con todo lo que lleva encima. */
const CON_EL_PROGRAMA: Mas = { aparte: [0, 0, 3], turno: 0.1 };
const CON_EL_NUCLEO: Mas = { aparte: [0, 0, -3], turno: 0.1 };

const nombre = (texto: string, cuerpo: number, en: readonly [number, number]): Impreso =>
  letra(texto, cuerpo, en, { letra: 'interfaz' });

/* — Los dos relojes ————————————————————————————————————————————————————————— */

interface Reloj {
  readonly id: 'envio' | 'terminacion';
  readonly huecos: number;
  readonly centro: V3;
  /** Del centro al centro de cada hueco. */
  readonly radio: number;
  readonly disco: number;
  /** A quién pertenece cada aguja. */
  readonly cabeza: Material;
  readonly cola: Material;
}
const ENVIO: Reloj = {
  id: 'envio',
  huecos: 8,
  centro: [-5.5, SUELO, -0.9],
  radio: 4.3,
  disco: 2.7,
  cabeza: DEL_NUCLEO,
  cola: DEL_PROGRAMA,
};
const TERMINACION: Reloj = {
  id: 'terminacion',
  huecos: 16,
  centro: [7.4, SUELO, -0.9],
  radio: 5.4,
  disco: 2.1,
  cabeza: DEL_PROGRAMA,
  cola: DEL_NUCLEO,
};
const ESFERA = 0.5;
const DISCO = 0.6;

/** El 0 está arriba, y se cuenta como en un reloj. */
const vuelta = ({ huecos }: Reloj, cuenta: number): number => (cuenta / huecos) * 2 * Math.PI;
function hacia(reloj: Reloj, cuenta: number, radio: number, alto: number): V3 {
  const [x, , z] = reloj.centro;
  const angulo = vuelta(reloj, cuenta);
  return [x + radio * Math.sin(angulo), alto, z - radio * Math.cos(angulo)];
}

function aguja(reloj: Reloj, cual: 'cabeza' | 'cola', cuenta: number, luz: number): Solido {
  // La cola va por encima y llega más lejos: juntas se siguen viendo las dos.
  const largo = reloj.radio - reloj.disco / 2 - (cual === 'cola' ? 0.5 : 1.1);
  const alto = SUELO + ESFERA + (cual === 'cola' ? 0.75 : 0.15);
  return caja(
    `aguja-${cual}-${reloj.id}`,
    `${cual}-de-${reloj.id}`,
    hacia(reloj, cuenta, largo / 2, alto),
    [cual === 'cola' ? 0.45 : 0.85, 0.4, largo],
    reloj[cual],
    {
      giro: [0, (-vuelta(reloj, cuenta) * 180) / Math.PI, 0],
      luz,
    },
  );
}

function esfera(
  reloj: Reloj,
  { cabeza, cola }: Estado['envio'],
  escrito: (i: number) => string,
): readonly Solido[] {
  const { id, huecos, centro, radio, disco } = reloj;
  const [x, , z] = centro;
  const ancho = 2 * radio + disco + 0.5;
  const dentro = id === 'envio' ? 'indices' : 'respuestas';
  const ocupado = (i: number): boolean => (((i - cabeza) % huecos) + huecos) % huecos < cola - cabeza;
  return [
    {
      id: `esfera-${id}`,
      pieza: id,
      forma: 'cilindro',
      en: [x, SUELO, z],
      mide: [ancho, ESFERA, ancho],
      material: 'papel',
    },
    {
      id: `eje-${id}`,
      pieza: id,
      forma: 'cilindro',
      en: [x, SUELO + ESFERA, z],
      mide: [1.1, 1.4, 1.1],
      material: 'aluminio',
    },
    ...Array.from({ length: huecos }, (_, i): Solido => ({
      id: `hueco-${id}-${String(i)}`,
      pieza: dentro,
      forma: 'cilindro',
      en: hacia(reloj, i, radio, SUELO + ESFERA),
      mide: [disco, DISCO, disco],
      material: 'papel',
      tono: i % 2 === 0 ? 0 : -0.15,
      luz: ocupado(i) ? 1 : 0,
      impresos: escrito(i) === NADA ? [] : [letra(escrito(i), 1.5)],
    })),
  ];
}

/* — Los cuatro contadores ———————————————————————————————————————————————————— */

/** Cada uno junto a su reloj, y en el borde del que lo mueve: el núcleo detrás y el programa delante. */
const CONTADORES = [
  ['cabeza-de-envio', -17.4, -6.5],
  ['cola-de-envio', -17.4, 6],
  ['cabeza-de-terminacion', 19, 6],
  ['cola-de-terminacion', 19, -6.5],
] as const;
type Contador = (typeof CONTADORES)[number][0];

function sitioDe(cual: Contador): V3 {
  const [, x, z] = CONTADORES.find(([id]) => id === cual) ?? [cual, 0, 0];
  return [x, SUELO, z];
}

const QUIEN_MUEVE: Partial<Record<Gesto, Contador>> = {
  'mueve-la-cola-de-envio': 'cola-de-envio',
  'mueve-la-cabeza-de-envio': 'cabeza-de-envio',
  'mueve-la-cola-de-terminacion': 'cola-de-terminacion',
  'mueve-la-cabeza-de-terminacion': 'cabeza-de-terminacion',
  'pasa-la-guardada': 'cola-de-terminacion',
};
const movido = ({ gesto }: Estado): Contador | undefined => (gesto === null ? undefined : QUIEN_MUEVE[gesto]);

function contadores(estado: Estado): readonly Solido[] {
  const vale: Readonly<Record<Contador, number>> = {
    'cabeza-de-envio': estado.envio.cabeza,
    'cola-de-envio': estado.envio.cola,
    'cabeza-de-terminacion': estado.terminacion.cabeza,
    'cola-de-terminacion': estado.terminacion.cola,
  };
  return CONTADORES.map(([id]) => {
    const reloj = id.endsWith('envio') ? ENVIO : TERMINACION;
    const cual = id.startsWith('cabeza') ? 'cabeza' : 'cola';
    return tarjeta(
      `contador-${id}`,
      id,
      sitioDe(id),
      {
        renglones: [`${cual} ${String(vale[id])}`],
        cuerpo: 1.6,
        ancho: 7.6,
        fondo: 2.4,
        grosor: 0.6,
        letra: 'interfaz',
        material: reloj[cual],
        ...(reloj[cual] === DEL_NUCLEO && { tinta: 'claro' }),
      },
      { luz: movido(estado) === id ? 1 : 0, aparte: [0, 0.8, 0], turno: 0.6 },
    );
  });
}

/* — Las entradas, con la primera abierta —————————————————————————————————————— */

const ENCARGO: V3 = [-19.7, SUELO, 0.6];
const ETIQUETA: V3 = [-14.6, SUELO, 0.6];
const RESPUESTA: V3 = [19, SUELO, -0.3];

function entradas({ encargo, etiqueta, respuesta, gesto }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 0.8, 0], turno: 0.7 };
  const abierta = { cuerpo: 1.5, fondo: 3.8, grosor: 0.6 };
  return [
    // Las otras siete, de canto una detrás de otra.
    ...Array.from({ length: 7 }, (_, i) =>
      caja(`entrada-${String(i + 1)}`, 'entradas', [-17.4, SUELO, -4.8 + i * 0.5], [10, 0.6, 0.34], 'papel', {
        tono: i % 2 === 0 ? -0.15 : 0,
      }),
    ),
    tarjeta(
      'encargo',
      'encargo',
      ENCARGO,
      { ...abierta, renglones: encargo, ancho: 5.4 },
      { ...mas, luz: gesto === 'escribe-el-encargo' ? 1 : 0 },
    ),
    tarjeta(
      'etiqueta',
      'etiqueta',
      ETIQUETA,
      { ...abierta, renglones: [etiqueta], ancho: 4.6 },
      { ...mas, luz: gesto === 'escribe-la-etiqueta' ? 1 : 0 },
    ),
    tarjeta(
      'respuesta',
      'respuestas',
      RESPUESTA,
      { ...abierta, renglones: respuesta, ancho: 7.6, fondo: 6.2 },
      { ...mas, luz: gesto === 'responde' || gesto === 'pasa-la-guardada' ? 1 : 0 },
    ),
  ];
}

/* — Las banderas ———————————————————————————————————————————————————————————— */

/** Entre los dos relojes, en el borde del núcleo, que es quien las sube. Abajo, no hay nada que decir. */
function banderas({ bandera }: Estado): readonly Solido[] {
  return [0, 1].flatMap((i) => {
    const x = -3 + i * 2.8;
    const izada = i === 1 && bandera;
    return [
      caja(`mastil-${String(i)}`, 'banderas', [x, SUELO, -7.1], [0.22, 2.3, 0.22], 'aluminio'),
      caja(
        `trapo-${String(i)}`,
        'banderas',
        [x + 1, izada ? SUELO + 1.2 : SUELO + 0.05, -7.1],
        [1.8, 1.05, 0.16],
        'laca',
        { luz: izada ? 1 : 0 },
      ),
    ];
  });
}

/* — El programa y el núcleo ——————————————————————————————————————————————————— */

const POR_ESCRIBIR: V3 = [-13.7, SUELO, PROGRAMA];
const LLAMADA: V3 = [-7, SUELO, PROGRAMA];
const BUFERES = { A: [-0.4, SUELO, PROGRAMA], B: [13.4, SUELO, PROGRAMA] } as const;
const OPERACION: V3 = [3.2, SUELO, NUCLEO];
const SOBRANTES: V3 = [11.4, SUELO, NUCLEO];
/** En la recta que sale del eje del reloj de envío y pasa entre el hueco 7 y el 0. */
const OJO: V3 = [-9.7, SUELO, NUCLEO];

function programa({ lleno, porEscribir, gesto }: Estado): readonly Solido[] {
  const mas = CON_EL_PROGRAMA;
  const [x0, y0, z0] = POR_ESCRIBIR;
  const entra = gesto === 'entra' || gesto === 'pasa-la-guardada';
  return [
    caja('bandeja-del-programa', 'programa', [0, 0, PROGRAMA], [LARGO, SUELO, FONDO], 'carton', {
      ...mas,
      impresos: [nombre('programa', 1.7, [-19.5, 0])],
    }),
    // Si no hay nada por escribir está dentro del cartón, donde no se ve.
    tarjeta(
      'por-escribir',
      'programa',
      [x0, porEscribir === null ? 0.1 : y0, z0],
      {
        renglones: porEscribir ?? [NADA, NADA],
        cuerpo: 1.35,
        ancho: 5,
        fondo: 3.8,
        grosor: porEscribir === null ? 0.1 : 0.6,
      },
      { ...mas, luz: gesto === 'va-a-escribir' ? 1 : 0 },
    ),
    tarjeta(
      'llamada',
      'entrar',
      LLAMADA,
      {
        renglones: ['io_uring', '_enter'],
        cuerpo: 1.5,
        ancho: 7.8,
        fondo: 4,
        grosor: 0.6,
        material: DEL_PROGRAMA,
      },
      { ...mas, luz: entra ? 1 : 0 },
    ),
    ...(['A', 'B'] as const).flatMap((cual): readonly Solido[] => {
      const [x, y, z] = BUFERES[cual];
      return [
        {
          id: `bufer-${cual}`,
          pieza: 'bufer',
          forma: 'vaso',
          en: [x, y, z],
          mide: [4, 1.2, 4],
          pared: 0.25,
          lleno: lleno === cual ? 0.9 : 0,
          material: 'papel',
          ...mas,
        },
        tarjeta(
          `nombre-${cual}`,
          'bufer',
          [x + 3.3, y, z + 0.6],
          { renglones: [cual], cuerpo: 1.7, ancho: 2.2, fondo: 2.6, grosor: 0.3 },
          { ...mas, luz: lleno === cual ? 1 : 0 },
        ),
      ];
    }),
  ];
}

/** Un cajón sin tapa: el fondo y sus cuatro paredes. */
function cajon(mas: Mas): readonly Solido[] {
  const [x, y, z] = SOBRANTES;
  const [ancho, alto, fondo] = [8.4, 0.8, 4.3];
  const pared = 0.25;
  const parte = (id: string, en: V3, mide: V3): Solido =>
    caja(`cajon-${id}`, 'sobrantes', en, mide, 'papel', { tono: -0.1, ...mas });
  return [
    parte('fondo', [x, y, z], [ancho, 0.1, fondo]),
    ...([-1, 1] as const).flatMap((lado) => [
      parte(
        lado < 0 ? 'izquierda' : 'derecha',
        [x + (lado * (ancho - pared)) / 2, y, z],
        [pared, alto, fondo],
      ),
      parte(lado < 0 ? 'detras' : 'delante', [x, y, z + (lado * (fondo - pared)) / 2], [ancho, alto, pared]),
    ]),
  ];
}

function nucleo({ operacion, sobrante, vigila, gesto }: Estado): readonly Solido[] {
  const mas = CON_EL_NUCLEO;
  const [x, y, z] = OJO;
  // Sin nada que vigilar, la bola descansa en la bandeja con la pupila hacia dentro.
  const sube = vigila ? 1.6 : 0;
  const pupila: V3 = vigila ? [x + 0.32, y + sube + 0.55, z + 0.62] : [x, y + 0.55, z];
  return [
    caja('bandeja-del-nucleo', 'nucleo', [0, 0, NUCLEO], [LARGO, SUELO, FONDO], 'carton', {
      ...mas,
      impresos: [nombre('núcleo', 1.7, [-20.1, 0])],
    }),
    {
      id: 'pie-del-hilo',
      pieza: 'hilo',
      forma: 'cilindro',
      en: OJO,
      mide: [0.7, sube + 0.2, 0.7],
      material: 'aluminio',
      ...mas,
    },
    {
      id: 'ojo-del-hilo',
      pieza: 'hilo',
      forma: 'esfera',
      en: [x, y + sube, z],
      mide: [2.2, 2.2, 2.2],
      material: 'papel',
      ...mas,
    },
    {
      id: 'pupila-del-hilo',
      pieza: 'hilo',
      forma: 'esfera',
      en: pupila,
      mide: [1.1, 1.1, 1.1],
      material: 'resina',
      ...mas,
    },
    tarjeta(
      'nombre-del-hilo',
      'hilo',
      [x + 5.4, y, z],
      {
        renglones: ['iou-sqp'],
        cuerpo: 1.65,
        ancho: 7.4,
        fondo: 2.6,
        grosor: 0.6,
      },
      mas,
    ),
    tarjeta(
      'operacion',
      'operacion',
      OPERACION,
      { renglones: operacion ?? [NADA, NADA], cuerpo: 1.7, ancho: 5.8, fondo: 4.2, grosor: 0.6 },
      { ...mas, luz: gesto === 'recoge' ? 1 : 0 },
    ),
    ...cajon(mas),
    // En el fondo del cajón, tan fina que no se nota, hasta que hay una que no cabe.
    tarjeta(
      'sobrante',
      'sobrantes',
      [SOBRANTES[0], SOBRANTES[1] + 0.35, SOBRANTES[2]],
      {
        renglones: sobrante ? ['16', '4096 B'] : [NADA, NADA],
        cuerpo: 1.3,
        ancho: 7,
        fondo: 3.4,
        grosor: sobrante ? 0.5 : 0.05,
      },
      { ...mas, luz: sobrante ? 1 : 0 },
    ),
  ];
}

/* — Quién toca qué en este paso ————————————————————————————————————————————————— */

/** Un punto encima de una tarjeta, corrido hacia un lado o hacia uno de sus dos cantos para no pisar la letra. */
const sobre = ([x, y, z]: V3, correX: number, correZ: number, alto = 0.6): V3 => [
  x + correX,
  y + alto,
  z + correZ,
];
/** De la bandeja del programa salen las manos, y de la del núcleo, los brazos. */
const mano = (x: number): V3 => [x, SUELO, PROGRAMA - FONDO / 2 + 0.3];
const brazo = (x: number): V3 => [x, SUELO, NUCLEO + FONDO / 2 - 0.3];

interface Tiro {
  readonly pieza: string;
  readonly de: V3;
  readonly a: V3;
  readonly cuando: readonly Gesto[];
  readonly material: Material;
  readonly arco?: number;
}

function tiros({ gesto, terminacion, lleno }: Estado): Readonly<Record<string, Tiro>> {
  const [x, y, z] = BUFERES[lleno ?? 'B'];
  /** El primer hueco que queda libre en el anillo de terminación, o el que se acaba de llenar. */
  const hueco = gesto === 'responde' && terminacion.cola === 0 ? 0 : terminacion.cola - 1;
  // Por el borde de fuera, para no pisar el número.
  const suHueco = hacia(TERMINACION, hueco, TERMINACION.radio + 0.75, SUELO + ESFERA + DISCO);
  return {
    // Por los dos lados de la cuenta de la cola, sin pasarle por encima.
    encarga: {
      pieza: 'encargo',
      de: mano(-22),
      a: sobre(ENCARGO, -2.3, 1.5),
      cuando: ['escribe-el-encargo'],
      material: DEL_PROGRAMA,
      arco: 2,
    },
    'pone-la-etiqueta': {
      pieza: 'etiqueta',
      de: mano(-13),
      a: sobre(ETIQUETA, 1.8, 1.5),
      cuando: ['escribe-la-etiqueta'],
      material: DEL_PROGRAMA,
      arco: 2,
    },
    'dice-el-puesto': {
      pieza: 'indices',
      de: hacia(ENVIO, 0, ENVIO.radio + 0.95, SUELO + ESFERA + DISCO),
      a: sobre(ETIQUETA, 1.8, -1.5),
      cuando: ['apunta-el-indice', 'recoge'],
      material: 'oro',
      arco: 3,
    },
    'sube-la-cola-de-envio': {
      pieza: 'cola-de-envio',
      de: mano(-17.4),
      a: sobre(sitioDe('cola-de-envio'), 0, 1),
      cuando: ['mueve-la-cola-de-envio'],
      material: DEL_PROGRAMA,
      arco: 0.5,
    },
    'sube-la-cabeza-de-terminacion': {
      pieza: 'cabeza-de-terminacion',
      de: mano(19),
      a: sobre(sitioDe('cabeza-de-terminacion'), 0, 1),
      cuando: ['mueve-la-cabeza-de-terminacion'],
      material: DEL_PROGRAMA,
      arco: 0.5,
    },
    // Entre las entradas y el reloj de envío.
    entra: {
      pieza: 'entrar',
      de: sobre(LLAMADA, -3.5, -1.6),
      a: brazo(-12.9),
      cuando: ['entra', 'pasa-la-guardada'],
      material: DEL_PROGRAMA,
      arco: 4,
    },
    recoge: {
      pieza: 'operacion',
      de: sobre(ETIQUETA, -1.9, -1.6),
      a: sobre(OPERACION, -2.6, 1.6),
      cuando: ['recoge'],
      material: DEL_NUCLEO,
      arco: 2,
    },
    'sube-la-cabeza-de-envio': {
      pieza: 'cabeza-de-envio',
      de: brazo(-17.4),
      a: sobre(sitioDe('cabeza-de-envio'), 0, -1),
      cuando: ['mueve-la-cabeza-de-envio'],
      material: DEL_NUCLEO,
      arco: 0.5,
    },
    'sube-la-cola-de-terminacion': {
      pieza: 'cola-de-terminacion',
      de: brazo(19),
      a: sobre(sitioDe('cola-de-terminacion'), 0, -1),
      cuando: ['mueve-la-cola-de-terminacion', 'pasa-la-guardada'],
      material: DEL_NUCLEO,
      arco: 0.5,
    },
    // Al búfer A llega por el hueco que dejan los dos relojes.
    'llena-el-bufer': {
      pieza: 'bufer',
      de: sobre(OPERACION, -2.7, 2),
      a: [x, y + 1.2, z],
      cuando: ['llena-el-bufer'],
      material: 'oro',
      arco: 2,
    },
    responde: {
      pieza: 'respuestas',
      de: sobre(OPERACION, 2.6, 1.6),
      a: suHueco,
      cuando: ['responde'],
      material: DEL_NUCLEO,
      arco: 1.6,
    },
    'guarda-la-que-no-cabe': {
      pieza: 'sobrantes',
      de: sobre(OPERACION, 2.6, -1.6),
      a: sobre(SOBRANTES, -3.5, -1.6, 1.4),
      cuando: ['guarda-la-que-no-cabe'],
      material: DEL_NUCLEO,
      arco: 1.6,
    },
    'pasa-la-guardada': {
      pieza: 'sobrantes',
      de: sobre(SOBRANTES, -3, 1.4),
      a: suHueco,
      cuando: ['pasa-la-guardada'],
      material: 'oro',
      arco: 1.6,
    },
  };
}

function gestos(estado: Estado): readonly Solido[] {
  const { gesto, vigila } = estado;
  return [
    ...Object.entries(tiros(estado)).flatMap(([id, { pieza, de, a, cuando, material, arco = 3 }]) =>
      flecha(
        id,
        pieza,
        de,
        a,
        { tendida: gesto !== null && cuando.includes(gesto), arco, radio: 0.13, material },
        { aparte: [0, 0.8, 0], turno: 0.8 },
      ),
    ),
    // El hilo que vigila no quita ojo al reloj de envío. Mira entre el hueco 7 y el 0.
    ...flecha(
      'mirada',
      'hilo',
      [OJO[0] + 0.5, OJO[1] + 2.6, OJO[2] + 1],
      [ENVIO.centro[0], SUELO + ESFERA + 1.5, ENVIO.centro[2]],
      { tendida: vigila, arco: 0, radio: 0.05, material: 'aluminio' },
      { ...CON_EL_NUCLEO, luz: 0 },
    ),
  ];
}

export function montaje(estado: Estado): Montaje {
  const { envio, terminacion, indices } = estado;
  const mueve = movido(estado);
  return {
    metros: 1e-2,
    pose: POSE,
    solidos: [
      caja('memoria', 'compartida', [0, 0, MEMORIA.centro], [LARGO, SUELO, MEMORIA.fondo], 'carton', {
        tono: 0.2,
        impresos: [
          nombre('envío', 1.6, [ENVIO.centro[0], 6.7]),
          nombre('terminación', 1.6, [TERMINACION.centro[0], 6.7]),
        ],
      }),
      ...esfera(ENVIO, envio, (i) => (i < indices ? String(i) : NADA)),
      aguja(ENVIO, 'cabeza', envio.cabeza, mueve === 'cabeza-de-envio' ? 1 : 0),
      aguja(ENVIO, 'cola', envio.cola, mueve === 'cola-de-envio' ? 1 : 0),
      ...esfera(TERMINACION, terminacion, String),
      aguja(TERMINACION, 'cabeza', terminacion.cabeza, mueve === 'cabeza-de-terminacion' ? 1 : 0),
      aguja(TERMINACION, 'cola', terminacion.cola, mueve === 'cola-de-terminacion' ? 1 : 0),
      ...contadores(estado),
      ...entradas(estado),
      ...banderas(estado),
      ...programa(estado),
      ...nucleo(estado),
      ...gestos(estado),
    ],
  };
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara([...programa(REPOSO), ...nucleo(REPOSO)], { grados: -12, altura: 46 }).pose;
