/**
 * El semáforo, con sus estados metidos unos en otros.
 *
 * Un estado es una idea, así que va de papel. «Funcionando» es una bandeja, y dentro hay otras tres, una por luz.
 * Las flechas son hilos, y la que vale para todo lo que hay dentro sale del borde de la bandeja. Lo único que tiene
 * cuerpo son las lentes. El evento es una tira que va pasando por quien le pregunta.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'una-averia-en-verde' | 'la-reparacion';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const INICIAL: Estado = { recorrido: 'una-averia-en-verde', paso: null };

type Luz = 'verde' | 'ambar' | 'rojo' | 'averiado';

/** Lo que hay sobre la mesa en un paso. */
interface Instante {
  readonly encendida: Luz | null;
  /** A cuál apunta `actual`. Cambia al final, cuando ya se ha entrado en el nuevo. */
  readonly actual: Luz;
  readonly reloj: boolean;
  /** Por dónde va la tira del evento. `null` si no hay ninguno. */
  readonly tira: V3 | null;
}

const PARED = 0.3;
const GRANDE = { ancho: 24, alto: 1.1, fondo: 13 };
const CHICA = { ancho: 6.2, alto: 1.5, fondo: 6.2 };
const Z = -2.2;

const SITIO: Readonly<Record<Luz, V3>> = {
  verde: [-7.5, PARED, Z],
  ambar: [0, PARED, Z],
  rojo: [7.5, PARED, Z],
  averiado: [19, 0, Z],
};
const NOMBRE: Readonly<Record<Luz, string>> = {
  verde: 'verde',
  ambar: 'ámbar',
  rojo: 'rojo',
  averiado: 'averiado',
};

const FUNCIONES_X = -19;
/** Cuánto suben los estados de dentro al despiezar, con los hilos que llevan atados. */
const SUBE = 5;

const TIRA = {
  cola: [FUNCIONES_X, 0.35, 7],
  procesar: [FUNCIONES_X, 1.1, 0],
  ir: [FUNCIONES_X, 1.1, -7],
  verde: [-7.5, 3, Z],
  averiado: [19, 2.8, Z],
  borde: [0, 2.6, 6.4],
  haciaLaAveria: [14, 3.4, 2.6],
  haciaLaVuelta: [14, 3.4, -4.6],
} as const satisfies Readonly<Record<string, V3>>;

const EN_VERDE: Instante = { encendida: 'verde', actual: 'verde', reloj: true, tira: null };
const EN_AVERIA: Instante = { encendida: 'averiado', actual: 'averiado', reloj: false, tira: null };

/** Uno por paso, en el orden de los recorridos de la lámina. */
const INSTANTES: Readonly<Record<Estado['recorrido'], readonly Instante[]>> = {
  'una-averia-en-verde': [
    EN_VERDE,
    { ...EN_VERDE, tira: TIRA.cola },
    { ...EN_VERDE, tira: TIRA.procesar },
    { ...EN_VERDE, tira: TIRA.verde },
    { ...EN_VERDE, tira: TIRA.borde },
    { ...EN_VERDE, tira: TIRA.haciaLaAveria },
    { ...EN_VERDE, tira: TIRA.ir },
    { ...EN_VERDE, encendida: null, tira: TIRA.ir },
    { ...EN_VERDE, encendida: null, reloj: false, tira: TIRA.ir },
    EN_AVERIA,
  ],
  'la-reparacion': [
    { ...EN_AVERIA, tira: TIRA.averiado },
    { ...EN_AVERIA, tira: TIRA.haciaLaVuelta },
    { ...EN_AVERIA, encendida: null, reloj: true, tira: TIRA.ir },
    { ...EN_AVERIA, encendida: null, reloj: true, tira: TIRA.ir },
    { encendida: 'rojo', actual: 'rojo', reloj: true, tira: null },
  ],
};
const EVENTO: Readonly<Record<Estado['recorrido'], string>> = {
  'una-averia-en-verde': 'avería',
  'la-reparacion': 'reparado',
};

const centrado = (
  texto: string,
  cuerpo: number,
  letra: 'interfaz' | 'codigo' = 'interfaz',
): readonly Impreso[] => [{ texto, en: [0, 0], cuerpo, letra }];

/** Una bandeja, con su nombre en una pestaña que asoma por delante. */
function bandeja(
  pieza: string,
  nombre: string,
  [x, y, z]: V3,
  { ancho, alto, fondo }: typeof GRANDE,
  sube: number,
): readonly Solido[] {
  return [
    {
      id: `bandeja-${pieza}`,
      pieza,
      forma: 'vaso',
      en: [x, y, z],
      mide: [ancho, alto, fondo],
      pared: PARED,
      material: 'carton',
      aparte: [0, sube, 0],
      turno: 0.6,
    },
    {
      id: `nombre-${pieza}`,
      pieza,
      forma: 'caja',
      en: [x, y, z + fondo / 2 + 0.7],
      mide: [nombre.length * 0.6 + 1.2, 0.14, 1.4],
      material: 'papel',
      aparte: [0, sube, 0],
      turno: 0.6,
      impresos: centrado(nombre, 0.95),
    },
  ];
}

/** Lo que se hace al entrar o al salir, escrito en una ficha. */
function ficha(pieza: string, texto: string, en: V3, ancho: number, sube: number, luz?: number): Solido {
  return {
    id: `ficha-${pieza}`,
    pieza,
    forma: 'caja',
    en,
    mide: [ancho, 0.16, 1.2],
    material: 'papel',
    tono: 0.1,
    ...(luz === undefined ? {} : { luz }),
    aparte: [0, sube, 0],
    turno: 0.3,
    impresos: centrado(texto, 0.72),
  };
}

/** Una flecha. El hilo va de un sitio a otro y acaba en un nudo, que dice hacia dónde se va. */
function flecha(id: string, pieza: string, en: V3, hasta: V3, arco: number, sube: number): readonly Solido[] {
  const comun = { pieza, material: 'cobre', aparte: [0, sube, 0], turno: 0.6 } as const;
  return [
    { ...comun, id, forma: 'hilo', en, hasta, arco, radio: 0.1 },
    {
      ...comun,
      id: `${id}-llega`,
      forma: 'esfera',
      en: [hasta[0], hasta[1] - 0.3, hasta[2]],
      mide: [0.6, 0.6, 0.6],
    },
  ];
}

const DE_DENTRO = ['verde', 'ambar', 'rojo'] as const;
const ARRIBA = PARED + CHICA.alto;
const MEDIO = CHICA.ancho / 2;

const ESTADOS: readonly Solido[] = [
  ...bandeja('funcionando', 'funcionando', [0, 0, 0], GRANDE, 0),
  ...DE_DENTRO.flatMap((cual) => bandeja(cual, NOMBRE[cual], SITIO[cual], CHICA, SUBE)),
  ...bandeja('averiado', NOMBRE.averiado, SITIO.averiado, CHICA, 0),
  ficha('apaga-la-verde', 'apaga la verde', [-7.5, 2 * PARED, -0.6], 5.5, SUBE + 3),
];

const FLECHAS: readonly Solido[] = [
  ...flecha('de-verde-a-ambar', 'con-tiempo', [-7.5 + MEDIO, ARRIBA, Z], [-MEDIO, ARRIBA, Z], 1.2, SUBE),
  ...flecha('de-ambar-a-rojo', 'con-tiempo', [MEDIO, ARRIBA, Z], [7.5 - MEDIO, ARRIBA, Z], 1.2, SUBE),
  ...flecha('de-rojo-a-verde', 'con-tiempo', [7.5, ARRIBA, Z - MEDIO], [-7.5, ARRIBA, Z - MEDIO], 3.4, SUBE),
  ...flecha(
    'a-la-averia',
    'con-averia',
    [GRANDE.ancho / 2, GRANDE.alto, 2],
    [19 - MEDIO, CHICA.alto, 0],
    1.4,
    0,
  ),
  ...flecha(
    'a-la-vuelta',
    'con-reparado',
    [19 - MEDIO, CHICA.alto, -4.6],
    [GRANDE.ancho / 2, GRANDE.alto, -4.6],
    1.4,
    0,
  ),
  {
    id: 'marca-de-inicio',
    pieza: 'empieza-por-rojo',
    forma: 'esfera',
    en: [7.5, PARED, 4.8],
    mide: [1.1, 1.1, 1.1],
    material: 'laca',
    aparte: [0, SUBE, 0],
    turno: 0.6,
  },
  ...flecha('hacia-el-rojo', 'empieza-por-rojo', [7.5, 1.2, 4.8], [7.5, ARRIBA, Z + MEDIO], 0.9, SUBE),
];

/** Las dos funciones que mueven la máquina, y la cola de la que comen. */
const MECANISMO: readonly Solido[] = [
  {
    id: 'cola',
    pieza: 'cola',
    forma: 'vaso',
    en: [FUNCIONES_X, 0, 7],
    mide: [7, 0.9, 3],
    pared: PARED,
    material: 'carton',
  },
  ficha('cola', 'cola de eventos', [FUNCIONES_X, 0, 9.4], 7, 0),
  ...[
    { pieza: 'procesar', texto: 'procesar', z: 0 },
    { pieza: 'ir', texto: 'ir_a', z: -7 },
  ].map(({ pieza, texto, z }): Solido => ({
    id: pieza,
    pieza,
    forma: 'caja',
    en: [FUNCIONES_X, 0, z],
    mide: [7, 1, 4.6],
    material: 'carton',
    tono: 0.2,
    impresos: [{ texto, en: [0, 1.5], cuerpo: 0.95, letra: 'codigo' }],
  })),
];

const lentes = (encendida: Luz | null): readonly Solido[] =>
  ([...DE_DENTRO, 'averiado'] as const).map((cual): Solido => {
    const [x, y, z] = SITIO[cual];
    return {
      id: `lente-${cual}`,
      pieza: cual,
      forma: 'cilindro',
      en: [x, y + PARED, z - 0.9],
      mide: [3.4, 0.9, 3.4],
      material: 'vidrio',
      ...(encendida === cual ? { luz: 1 } : {}),
      aparte: [0, cual === 'averiado' ? 3 : SUBE + 3, 0],
      turno: 0.3,
    };
  });

/** La pestaña de `actual` y el hilo que va hasta el estado al que apunta. */
function puntero(actual: Luz): readonly Solido[] {
  const [x, y, z] = SITIO[actual];
  const sube = actual === 'averiado' ? 0 : SUBE;
  return [
    {
      id: 'actual',
      pieza: 'actual',
      forma: 'caja',
      en: [0, 0, -11],
      mide: [5.4, 0.5, 2],
      material: 'papel',
      aparte: [0, sube, 0],
      turno: 0.6,
      impresos: centrado('actual', 0.95, 'codigo'),
    },
    ...flecha('actual-apunta', 'actual', [0, 0.5, -11], [x + 1, y + CHICA.alto, z - MEDIO], 0.8, sube),
  ];
}

const reloj = (enMarcha: boolean): readonly Solido[] => [
  ficha('arranca-el-reloj', 'arranca el reloj', [-6.4, PARED, 4.5], 7.6, 3, enMarcha ? 0.6 : 0),
  ficha('para-el-reloj', 'para el reloj', [1.6, PARED, 4.5], 6.4, 3),
];

const tira = (texto: string, en: V3): Solido => ({
  id: 'evento',
  pieza: 'cola',
  forma: 'caja',
  en,
  mide: [4.6, 0.14, 1.6],
  material: 'papel',
  luz: 0.7,
  aparte: [0, SUBE + 4, 0],
  turno: 0,
  impresos: centrado(texto, 0.95),
});

export function montaje({ recorrido, paso }: Estado): Montaje {
  const ahora = (paso === null ? undefined : INSTANTES[recorrido][paso]) ?? EN_VERDE;
  return {
    metros: 0.01,
    pose: { mira: [0, 0.5, -0.5], distancia: 92, grados: -10, altura: 54 },
    solidos: [
      ...ESTADOS,
      ...FLECHAS,
      ...MECANISMO,
      ...lentes(ahora.encendida),
      ...puntero(ahora.actual),
      ...reloj(ahora.reloj),
      ...(ahora.tira === null ? [] : [tira(EVENTO[recorrido], ahora.tira)]),
    ],
  };
}
