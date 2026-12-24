/**
 * Dos relojes entre dos bandejas. Delante, el programa; al fondo, el núcleo; en medio, la memoria que ven los dos. Cada anillo es una esfera con sus huecos alrededor y dos agujas, la cabeza y la cola. Las de cobre las mueve el
 * programa y las oscuras, el núcleo. Con las dos agujas juntas, el anillo está vacío.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Quién está haciendo algo en este paso, y dónde. */
type Gesto =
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
  readonly etiqueta: string;
  readonly operacion: readonly [string, string] | null;
  /** El hueco de terminación que se mira de cerca, y lo que lleva escrito. */
  readonly respuesta: readonly [string, string];
  /** En qué búfer han caído los bytes. */
  readonly lleno: 'A' | 'B' | null;
  readonly sobrante: boolean;
  readonly bandera: boolean;
  readonly gesto: Gesto | null;
}

const NADA = '';
const RECIEN_CREADO: Estado = {
  envio: { cabeza: 0, cola: 0 },
  terminacion: { cabeza: 0, cola: 0 },
  indices: 0,
  encargo: [NADA, NADA],
  etiqueta: NADA,
  operacion: null,
  respuesta: [NADA, NADA],
  lleno: null,
  sobrante: false,
  bandera: false,
  gesto: null,
};
const LEER = ['leer', 'en B'] as const;

export const REPOSO: Estado = {
  ...RECIEN_CREADO,
  envio: { cabeza: 8, cola: 11 },
  terminacion: { cabeza: 4, cola: 7 },
  indices: 8,
  encargo: LEER,
  etiqueta: '2019',
  operacion: ['leer', 'en A'],
  respuesta: ['hueco 4', '2015  4096'],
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
    { lleno: 'B', gesto: 'llena-el-bufer' },
    { operacion: null, respuesta: ['hueco 0', '2019  4096'], gesto: 'responde' },
    { terminacion: { cabeza: 0, cola: 1 }, gesto: 'mueve-la-cola-de-terminacion' },
    { terminacion: { cabeza: 1, cola: 1 }, gesto: 'mueve-la-cabeza-de-terminacion' },
  ]),
  'media-peticion': encadenados({ ...RECIEN_CREADO, etiqueta: '2019', indices: 1 }, [
    { encargo: ['escribir', 'en A'], gesto: 'escribe-el-encargo' },
    { encargo: ['leer', 'en A'], envio: { cabeza: 0, cola: 1 }, gesto: 'mueve-la-cola-de-envio' },
    { operacion: ['leer', 'en A'], gesto: 'recoge' },
    { lleno: 'A', gesto: 'llena-el-bufer' },
  ]),
  'mas-respuestas-que-huecos': encadenados(
    {
      ...RECIEN_CREADO,
      encargo: LEER,
      etiqueta: '16',
      indices: 8,
      lleno: 'B',
      respuesta: ['hueco 0', '0  4096'],
    },
    [
      {
        envio: { cabeza: 17, cola: 17 },
        terminacion: { cabeza: 0, cola: 12 },
        operacion: ['faltan', '5'],
        gesto: 'mueve-la-cola-de-envio',
      },
      { terminacion: { cabeza: 0, cola: 16 }, operacion: ['falta', '1'], gesto: 'responde' },
      { operacion: null, sobrante: true, gesto: 'guarda-la-que-no-cabe' },
      { bandera: true, gesto: 'levanta-la-bandera' },
      { terminacion: { cabeza: 16, cola: 16 }, gesto: 'mueve-la-cabeza-de-terminacion' },
      {
        terminacion: { cabeza: 16, cola: 17 },
        respuesta: ['hueco 0', '16  4096'],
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
  centro: [-7.6, SUELO, -4.4],
  radio: 4,
  disco: 2.5,
  cabeza: DEL_NUCLEO,
  cola: DEL_PROGRAMA,
};
const TERMINACION: Reloj = {
  id: 'terminacion',
  huecos: 16,
  centro: [6.4, SUELO, -4.4],
  radio: 5.8,
  disco: 2.05,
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
  const largo = reloj.radio - reloj.disco / 2 - (cual === 'cola' ? 0.1 : 0.9);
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
      aparte: [0, cual === 'cola' ? 5 : 3.6, 0],
      turno: 0.5,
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
  const ancho = 2 * radio + disco + 0.7;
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
      impresos: escrito(i) === NADA ? [] : [letra(escrito(i), 1.05)],
      aparte: [0, 2, 0],
      turno: 0.2,
    })),
  ];
}

/* — Los cuatro contadores ———————————————————————————————————————————————————— */

const FILA = 5;
const CONTADORES = [
  ['cabeza-de-envio', -10.6],
  ['cola-de-envio', -4.8],
  ['cabeza-de-terminacion', 3.2],
  ['cola-de-terminacion', 9],
] as const;
type Contador = (typeof CONTADORES)[number][0];

const sitioDe = (cual: Contador): V3 => [CONTADORES.find(([id]) => id === cual)?.[1] ?? 0, SUELO, FILA];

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
    const [x, y, z] = sitioDe(id);
    const reloj = id.endsWith('envio') ? ENVIO : TERMINACION;
    const cual = id.startsWith('cabeza') ? 'cabeza' : 'cola';
    return tarjeta(
      `contador-${id}`,
      id,
      [x, y, z],
      {
        renglones: [cual, String(vale[id])],
        cuerpo: 1.2,
        ancho: 5.4,
        fondo: 3.4,
        grosor: 0.6,
        material: reloj[cual],
        ...(reloj[cual] === DEL_NUCLEO && { tinta: 'claro' }),
      },
      { luz: movido(estado) === id ? 1 : 0, aparte: [0, 1.5, 0], turno: 0.6 },
    );
  });
}

/* — Las entradas, con la primera abierta —————————————————————————————————————— */

const ENTRADAS = 9.6;
const ENCARGO: V3 = [-9.4, SUELO, ENTRADAS];
const ETIQUETA: V3 = [-3.3, SUELO, ENTRADAS];
const RESPUESTA: V3 = [8.4, SUELO, ENTRADAS];

function entradas({ encargo, etiqueta, respuesta, gesto }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.5, 0], turno: 0.7 };
  const vacias = Array.from({ length: 7 }, (_, i) =>
    caja(
      `entrada-${String(i + 1)}`,
      'entradas',
      [-0.3 + i * 0.75, SUELO, ENTRADAS],
      [0.55, 0.6, 3.6],
      'papel',
      {
        tono: i % 2 === 0 ? -0.15 : 0,
      },
    ),
  );
  return [
    ...vacias,
    tarjeta(
      'encargo',
      'encargo',
      ENCARGO,
      { renglones: encargo, cuerpo: 1.2, ancho: 7.2, fondo: 3.6, grosor: 0.6 },
      { ...mas, luz: gesto === 'escribe-el-encargo' ? 1 : 0 },
    ),
    tarjeta(
      'etiqueta',
      'etiqueta',
      ETIQUETA,
      { renglones: [etiqueta], cuerpo: 1.2, ancho: 4.6, fondo: 3.6, grosor: 0.6 },
      { ...mas, luz: gesto === 'escribe-la-etiqueta' ? 1 : 0 },
    ),
    tarjeta(
      'respuesta',
      'respuestas',
      RESPUESTA,
      { renglones: respuesta, cuerpo: 1.2, ancho: 9, fondo: 3.6, grosor: 0.6 },
      { ...mas, luz: gesto === 'responde' || gesto === 'pasa-la-guardada' ? 1 : 0 },
    ),
  ];
}

/* — Las banderas ———————————————————————————————————————————————————————————— */

/** Tumbadas mientras no hay nada que decir. */
function banderas({ bandera }: Estado): readonly Solido[] {
  return [0, 1].flatMap((i) => {
    const x = -4.4 + i * 1.8;
    const izada = i === 1 && bandera;
    return [
      caja(`mastil-${String(i)}`, 'banderas', [x, SUELO, -10.4], [0.25, 4.2, 0.25], 'aluminio'),
      caja(
        `trapo-${String(i)}`,
        'banderas',
        [x + 0.75, izada ? SUELO + 2.9 : SUELO + 0.2, -10.4],
        [1.2, 1.2, 0.15],
        'laca',
        { luz: izada ? 1 : 0 },
      ),
    ];
  });
}

/* — El programa y el núcleo ——————————————————————————————————————————————————— */

const PROGRAMA = 17.4;
const NUCLEO = -17;
const LLAMADA: V3 = [-9.6, SUELO, PROGRAMA];
const BUFERES = { A: [0.4, SUELO, PROGRAMA], B: [8.8, SUELO, PROGRAMA] } as const;
const OPERACION: V3 = [2.4, SUELO, NUCLEO];
const SOBRANTES: V3 = [10.4, SUELO, NUCLEO];
const OJO: V3 = [-3, SUELO, NUCLEO];

function programa({ lleno, gesto }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.5, 0], turno: 0.4 };
  const entra = gesto === 'entra' || gesto === 'pasa-la-guardada';
  const suyos = [
    tarjeta(
      'llamada',
      'entrar',
      LLAMADA,
      {
        renglones: ['io_uring', '_enter'],
        cuerpo: 1.2,
        ancho: 9,
        fondo: 3.8,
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
          mide: [4.4, 2, 4.4],
          pared: 0.25,
          lleno: lleno === cual ? 0.9 : 0,
          material: 'papel',
          ...mas,
        },
        tarjeta(
          `nombre-${cual}`,
          'bufer',
          [x + 3.4, y, z + 1],
          { renglones: [cual], cuerpo: 1.4, ancho: 2, fondo: 2.2, grosor: 0.3 },
          { ...mas, luz: lleno === cual ? 1 : 0 },
        ),
      ];
    }),
  ];
  return [bandeja('bandeja-del-programa', 'programa', suyos, { margen: 0.8, grosor: SUELO }), ...suyos];
}

function nucleo({ operacion, sobrante, gesto }: Estado): readonly Solido[] {
  const mas: Mas = { aparte: [0, 1.5, 0], turno: 0.4 };
  const [x, y, z] = OJO;
  const suyos: readonly Solido[] = [
    {
      id: 'pie-del-hilo',
      pieza: 'hilo',
      forma: 'cilindro',
      en: OJO,
      mide: [1, 2.4, 1],
      material: 'aluminio',
    },
    {
      id: 'ojo-del-hilo',
      pieza: 'hilo',
      forma: 'esfera',
      en: [x, y + 2.3, z],
      mide: [2, 2, 2],
      material: 'vidrio',
    },
    tarjeta(
      'nombre-del-hilo',
      'hilo',
      [x - 6, y, z],
      {
        renglones: ['iou-sqp'],
        cuerpo: 1.4,
        ancho: 8,
        fondo: 2.8,
        grosor: 0.6,
        material: DEL_NUCLEO,
        tinta: 'claro',
      },
      mas,
    ),
    tarjeta(
      'operacion',
      'operacion',
      OPERACION,
      { renglones: operacion ?? [NADA, NADA], cuerpo: 1.2, ancho: 6.2, fondo: 3.8, grosor: 0.6 },
      { ...mas, luz: operacion === null ? 0 : gesto === 'recoge' ? 1 : 0.4 },
    ),
    {
      id: 'cajon-de-las-que-no-caben',
      pieza: 'sobrantes',
      forma: 'vaso',
      en: SOBRANTES,
      mide: [8.8, 1.2, 4],
      pared: 0.25,
      material: 'papel',
      ...mas,
    },
    // En el fondo del cajón, tan fina que no se nota, hasta que hay una que no cabe.
    tarjeta(
      'sobrante',
      'sobrantes',
      [SOBRANTES[0], SOBRANTES[1] + (sobrante ? 0.8 : 0.05), SOBRANTES[2]],
      {
        renglones: [sobrante ? '16  4096' : NADA],
        cuerpo: 1.2,
        ancho: 7.6,
        fondo: 2.8,
        grosor: sobrante ? 0.6 : 0.05,
      },
      { ...mas, luz: sobrante ? 1 : 0 },
    ),
  ];
  return [bandeja('bandeja-del-nucleo', 'nucleo', suyos, { margen: 0.8, grosor: SUELO }), ...suyos];
}

/* — Quién toca qué en este paso ————————————————————————————————————————————————— */

/** Un punto encima de una tarjeta, corrido hacia un lado o hacia uno de sus dos cantos para no pisar la letra. */
const sobre = ([x, y, z]: V3, correX: number, correZ: number, alto = 0.6): V3 => [
  x + correX,
  y + alto,
  z + correZ,
];
/** De la bandeja del programa salen las manos, y de la del núcleo, los brazos. */
const mano = (x: number): V3 => [x, SUELO, PROGRAMA - 2.8];
const brazo = (x: number): V3 => [x, SUELO, NUCLEO + 2.8];
/** El borde de la memoria, por donde se pasa sin tapar los relojes. */
const BORDE = 14.3;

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
  const suHueco = hacia(TERMINACION, hueco, TERMINACION.radio, SUELO + ESFERA + DISCO);
  return {
    encarga: {
      pieza: 'encargo',
      de: mano(-12),
      a: sobre(ENCARGO, -2.6, 1.5),
      cuando: ['escribe-el-encargo'],
      material: DEL_PROGRAMA,
      arco: 2,
    },
    'pone-la-etiqueta': {
      pieza: 'etiqueta',
      de: mano(-3.3),
      a: sobre(ETIQUETA, 0, 1.5),
      cuando: ['escribe-la-etiqueta'],
      material: DEL_PROGRAMA,
      arco: 2,
    },
    'dice-el-puesto': {
      pieza: 'indices',
      de: hacia(ENVIO, 0, ENVIO.radio, SUELO + ESFERA + DISCO),
      a: sobre(ENCARGO, 2.8, -1.4),
      cuando: ['apunta-el-indice', 'recoge'],
      material: 'oro',
      arco: 5,
    },
    'sube-la-cola-de-envio': {
      pieza: 'cola-de-envio',
      de: mano(-5.7),
      a: sobre(sitioDe('cola-de-envio'), -0.9, 1.5),
      cuando: ['mueve-la-cola-de-envio'],
      material: DEL_PROGRAMA,
      arco: 4,
    },
    'sube-la-cabeza-de-terminacion': {
      pieza: 'cabeza-de-terminacion',
      de: mano(3.2),
      a: sobre(sitioDe('cabeza-de-terminacion'), 0, 1.5),
      cuando: ['mueve-la-cabeza-de-terminacion'],
      material: DEL_PROGRAMA,
      arco: 4,
    },
    entra: {
      pieza: 'entrar',
      de: sobre(LLAMADA, -4, -1.4),
      a: brazo(-BORDE + 1.6),
      cuando: ['entra', 'pasa-la-guardada'],
      material: DEL_PROGRAMA,
      arco: 7,
    },
    recoge: {
      pieza: 'operacion',
      de: sobre(ENCARGO, 3.2, -1.4),
      a: sobre(OPERACION, -1.6, 1.6),
      cuando: ['recoge'],
      material: DEL_NUCLEO,
      arco: 7,
    },
    'sube-la-cabeza-de-envio': {
      pieza: 'cabeza-de-envio',
      de: brazo(-BORDE + 1.6),
      a: sobre(sitioDe('cabeza-de-envio'), -2.4, -1.4),
      cuando: ['mueve-la-cabeza-de-envio'],
      material: DEL_NUCLEO,
      arco: 4,
    },
    'sube-la-cola-de-terminacion': {
      pieza: 'cola-de-terminacion',
      de: brazo(BORDE),
      a: sobre(sitioDe('cola-de-terminacion'), 2.4, -1.4),
      cuando: ['mueve-la-cola-de-terminacion', 'pasa-la-guardada'],
      material: DEL_NUCLEO,
      arco: 4,
    },
    'llena-el-bufer': {
      pieza: 'bufer',
      de: sobre(OPERACION, 1.6, 1.6),
      a: [x, y + 2, z],
      cuando: ['llena-el-bufer'],
      material: 'oro',
      arco: 10,
    },
    responde: {
      pieza: 'respuestas',
      de: sobre(OPERACION, 2.4, 1.6),
      a: suHueco,
      cuando: ['responde'],
      material: DEL_NUCLEO,
      arco: 2,
    },
    'guarda-la-que-no-cabe': {
      pieza: 'sobrantes',
      de: sobre(OPERACION, 2.4, -1.4),
      a: sobre(SOBRANTES, -3, -1.2, 1.4),
      cuando: ['guarda-la-que-no-cabe'],
      material: DEL_NUCLEO,
      arco: 2.4,
    },
    'pasa-la-guardada': {
      pieza: 'sobrantes',
      de: sobre(SOBRANTES, -3, 1.2),
      a: suHueco,
      cuando: ['pasa-la-guardada'],
      material: 'oro',
      arco: 2.4,
    },
  };
}

function gestos(estado: Estado): readonly Solido[] {
  const { gesto } = estado;
  return [
    ...Object.entries(tiros(estado)).flatMap(([id, { pieza, de, a, cuando, material, arco = 3 }]) =>
      flecha(
        id,
        pieza,
        de,
        a,
        { tendida: gesto !== null && cuando.includes(gesto), arco, radio: 0.13, material },
        { aparte: [0, 1.5, 0], turno: 0.8 },
      ),
    ),
    // El hilo que vigila mira la cola todo el rato, por el hueco que dejan los dos relojes.
    ...flecha('mirada', 'hilo', sobre(OJO, 0, 0.9, 3.3), sobre(sitioDe('cola-de-envio'), 2.2, -1.4), {
      arco: 0,
      radio: 0.05,
      material: 'aluminio',
    }),
  ];
}

export function montaje(estado: Estado): Montaje {
  const { envio, terminacion, indices } = estado;
  const mueve = movido(estado);
  const compartidos = [
    ...esfera(ENVIO, envio, (i) => (i < indices ? String(i) : NADA)),
    aguja(ENVIO, 'cabeza', envio.cabeza, mueve === 'cabeza-de-envio' ? 1 : 0),
    aguja(ENVIO, 'cola', envio.cola, mueve === 'cola-de-envio' ? 1 : 0),
    ...esfera(TERMINACION, terminacion, String),
    aguja(TERMINACION, 'cabeza', terminacion.cabeza, mueve === 'cabeza-de-terminacion' ? 1 : 0),
    aguja(TERMINACION, 'cola', terminacion.cola, mueve === 'cola-de-terminacion' ? 1 : 0),
    ...contadores(estado),
    ...entradas(estado),
    ...banderas(estado),
  ];
  return {
    metros: 1e-2,
    pose: POSE,
    solidos: [
      caja('memoria', 'compartida', [0, 0, 0.1], [30.4, SUELO, 23.4], 'carton', { tono: 0.2 }),
      ...compartidos,
      ...programa(estado),
      ...nucleo(estado),
      ...gestos(estado),
    ],
  };
}

const DESDE = { grados: -10, altura: 50 };
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(
  [...programa(REPOSO), ...nucleo(REPOSO), ...entradas(REPOSO), ...banderas(REPOSO)],
  DESDE,
).pose;
