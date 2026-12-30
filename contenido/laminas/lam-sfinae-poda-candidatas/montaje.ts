/**
 * Dos llamadas, una detrás de otra, cada una con su atril. En un caso solo se ve la suya. En el tablero está la declaración
 * de la plantilla, con un hueco en cada sitio donde pone `T`, y debajo hay un cajón cerrado con el cuerpo. A la izquierda
 * sale el tipo que se deduce, un taco que hay que ir poniendo en los huecos de arriba abajo.
 *
 * Si algo no encaja en el tablero, la plantilla se da la vuelta y su sitio lo ocupa la otra función. Si para saber qué va en
 * un renglón hay que abrir otra caja y el fallo está dentro de esa, la llamada se queda parada. El cajón del cuerpo se abre
 * al final, cuando la plantilla ya ha ganado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, dePie, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { SITUACIONES } from './situaciones.ts';
import type { Carril, Cual, Escrito, Renglon, Situacion } from './situaciones.ts';

/** Hasta dónde se ha llegado en una de las dos llamadas. */
interface Avance {
  readonly deducido: boolean;
  /** Los renglones de la declaración que ya se han mirado, de arriba abajo. */
  readonly mirados: number;
  /** Si ya se ha visto que algo no encaja. */
  readonly falla: boolean;
  readonly otraPlantilla: 'cerrada' | 'abierta' | 'comprobada';
  readonly cajon: boolean;
  readonly acaba: 'se retira' | 'no compila' | null;
  readonly vuelta: boolean;
  /** Cómo le va a la otra función. */
  readonly leVa: 'espera' | 'la llaman' | 'pierde';
}

export interface Estado {
  /** En reposo están las dos llamadas, y en un caso, solo la suya. */
  readonly llamadas: readonly (Situacion & Avance)[];
  readonly mira: string | null;
}

const AL_LLEGAR: Avance = {
  deducido: false,
  mirados: 0,
  falla: false,
  otraPlantilla: 'cerrada',
  cajon: false,
  acaba: null,
  vuelta: false,
  leVa: 'espera',
};
const CON_EL_TIPO: Partial<Avance> = { deducido: true };
const hasta = (mirados: number): Partial<Avance> => ({ deducido: true, mirados });
const FALLA: Partial<Avance> = { falla: true };
const SE_RETIRA: Partial<Avance> = { acaba: 'se retira', vuelta: true };
const SE_QUEDA_LA_OTRA: Partial<Avance> = { ...SE_RETIRA, leVa: 'la llaman' };
const NO_COMPILA: Partial<Avance> = { acaba: 'no compila' };
const GANA: Partial<Avance> = { leVa: 'pierde' };

export const REPOSO: Estado = {
  llamadas: [
    { ...AL_LLEGAR, ...SITUACIONES['un-siete'], ...hasta(4), ...FALLA, acaba: 'se retira' },
    {
      ...AL_LLEGAR,
      ...SITUACIONES['uno-de-mas-adentro'],
      ...hasta(2),
      otraPlantilla: 'abierta',
      ...NO_COMPILA,
    },
  ],
  mira: null,
};

type Paso = readonly [mira: string, cambia?: Partial<Avance>];
/** Los pasos de una situación. Cada uno parte de cómo quedó el anterior y dice solo lo que cambia. */
function pasos(cual: Cual, ...suyos: readonly Paso[]): readonly Estado[] {
  const situacion: Situacion = SITUACIONES[cual];
  return suyos.map(([mira], i) => ({
    llamadas: [
      suyos
        .slice(0, i + 1)
        .reduce((antes, [, cambia]) => ({ ...antes, ...cambia }), { ...situacion, ...AL_LLEGAR }),
    ],
    mira,
  }));
}

export const estadoDelPaso = pasosDe<Estado>({
  'un-siete': pasos(
    'un-siete',
    ['llamada'],
    ['deduce', CON_EL_TIPO],
    ['sustituye/parametros', hasta(4)],
    ['vista', FALLA],
    ['retirada', SE_RETIRA],
    ['otra', SE_QUEDA_LA_OTRA],
  ),
  'un-vector': pasos(
    'un-vector',
    ['llamada'],
    ['deduce', CON_EL_TIPO],
    ['sustituye/parametros', hasta(4)],
    ['otra', GANA],
    ['cuerpo', { cajon: true }],
  ),
  'dos-tipos': pasos(
    'dos-tipos',
    ['llamada'],
    ['deduce', { ...CON_EL_TIPO, ...FALLA }],
    ['retirada', SE_RETIRA],
    ['otra', SE_QUEDA_LA_OTRA],
  ),
  'en-la-lista': pasos(
    'en-la-lista',
    ['deduce', CON_EL_TIPO],
    ['sustituye/plantilla', hasta(2)],
    ['vista', FALLA],
    ['retirada', SE_QUEDA_LA_OTRA],
  ),
  'en-lo-que-devuelve': pasos(
    'en-lo-que-devuelve',
    ['deduce', CON_EL_TIPO],
    ['sustituye/fuera', hasta(2)],
    ['vista', FALLA],
    ['retirada', SE_QUEDA_LA_OTRA],
  ),
  'una-expresion': pasos(
    'una-expresion',
    ['deduce', CON_EL_TIPO],
    ['sustituye/fuera', hasta(2)],
    ['vista', FALLA],
    ['retirada', SE_QUEDA_LA_OTRA],
  ),
  privado: pasos(
    'privado',
    ['llamada'],
    ['deduce', CON_EL_TIPO],
    ['sustituye/parametros', hasta(4)],
    ['vista', FALLA],
    ['retirada', SE_QUEDA_LA_OTRA],
  ),
  'sin-otra': pasos(
    'sin-otra',
    ['llamada', CON_EL_TIPO],
    ['vista', { ...hasta(4), ...FALLA }],
    ['retirada', SE_RETIRA],
    ['error', NO_COMPILA],
  ),
  'en-el-cuerpo': pasos(
    'en-el-cuerpo',
    ['deduce', CON_EL_TIPO],
    ['sustituye/parametros', hasta(3)],
    ['otra', GANA],
    ['cuerpo', { cajon: true, ...FALLA }],
    ['error', NO_COMPILA],
  ),
  'en-el-valor-por-defecto': pasos(
    'en-el-valor-por-defecto',
    ['deduce', CON_EL_TIPO],
    ['sustituye/parametros', hasta(3)],
    ['otra', GANA],
    ['sustituye/parametros', { ...hasta(4), ...FALLA }],
    ['error', NO_COMPILA],
  ),
  'con-el-segundo': pasos(
    'con-el-segundo',
    ['llamada'],
    ['sustituye/parametros', hasta(3)],
    ['otra', GANA],
    ['cuerpo', { cajon: true }],
  ),
  'uno-de-mas-adentro': pasos(
    'uno-de-mas-adentro',
    ['llamada'],
    ['deduce', CON_EL_TIPO],
    ['sustituye/fuera', hasta(2)],
    ['dentro', { otraPlantilla: 'abierta' }],
    ['dentro/pide', { otraPlantilla: 'comprobada' }],
    ['error', NO_COMPILA],
  ),
  'de-ocho-bytes': pasos(
    'de-ocho-bytes',
    ['llamada', CON_EL_TIPO],
    ['sustituye/fuera', hasta(2)],
    ['dentro/pide', { otraPlantilla: 'comprobada' }],
    ['sustituye/parametros', hasta(3)],
    ['otra', GANA],
    ['cuerpo', { cajon: true }],
  ),
  'la-caja-vacia': pasos(
    'la-caja-vacia',
    ['sustituye/fuera', hasta(2)],
    ['dentro', { otraPlantilla: 'abierta' }],
    ['vista', FALLA],
    ['retirada', SE_RETIRA],
    ['otra', SE_QUEDA_LA_OTRA],
  ),
  'la-condicion-antes': pasos(
    'la-condicion-antes',
    ['deduce', CON_EL_TIPO],
    ['sustituye/plantilla', { ...hasta(2), ...FALLA }],
    ['dentro', SE_RETIRA],
    ['otra', SE_QUEDA_LA_OTRA],
  ),
}) satisfies EstadoDelPaso<Estado>;

/** Tres columnas: la llamada, el atril y lo que pasa. Las de los lados se abren un poco más en la de atrás. */
const X: Readonly<Record<Carril, Readonly<Record<'izquierda' | 'derecha', number>>>> = {
  medir: { izquierda: -16, derecha: 12.7 },
  envolver: { izquierda: -15.6, derecha: 12.4 },
};
const EN_MEDIO_X = -2.6;
const ANCHO = { izquierda: 9, tablilla: 15.8, atril: 16.4, derecha: 12.2 } as const;
/** Dónde cae el borde de delante de cada atril. */
const FRENTE: Readonly<Record<Carril, number>> = { medir: -2.6, envolver: 6 };

const PASO = 1.8;
const TABLILLA = 1.6;
/** El tablero mira un poco hacia quien lee, y deja debajo sitio para el cajón. */
const GRADOS = 24;
const CUESTA = (GRADOS * Math.PI) / 180;
const ALZA = 1.2;
const GRUESO = 0.3;
/** Lo que se levanta el tablero al darse la vuelta, para que quepa debajo lo que llevaba encima, y lo que se adelanta. */
const DEBAJO = 1.3;
const ADELANTE = 0.5;
const APERTURA = 2.3;

const fondoDe = (cuantos: number): number => cuantos * PASO + 0.4;

interface Sitio {
  readonly en: V3;
  readonly giro?: V3;
}
const enSuSitio = (solido: Solido, sitio: Sitio): Solido => ({ ...solido, ...sitio });

interface Atril {
  readonly z: number;
  readonly cuantos: number;
  readonly vuelta: boolean;
}
/** Un sitio del tablero: a la altura de un renglón, corrido hacia la derecha y separado de su cara. */
function enElTablero({ z, cuantos, vuelta }: Atril, renglon: number, corre = 0, separado = 0): Sitio {
  const fondo = fondoDe(cuantos);
  const sube = fondo - 0.2 - (renglon + 0.5) * PASO;
  const [largo, alto] = vuelta ? [fondo - sube - ADELANTE, DEBAJO + GRUESO - separado] : [sube, separado];
  return {
    en: [
      EN_MEDIO_X + corre,
      ALZA + largo * Math.sin(CUESTA) + alto * Math.cos(CUESTA),
      z - largo * Math.cos(CUESTA) + alto * Math.sin(CUESTA),
    ],
    giro: [vuelta ? GRADOS + 180 : GRADOS, 0, 0],
  };
}

const ORIGEN: V3 = [0, 0, 0];

/** El taco con el nombre del tipo. Cuanto más largo es el nombre, más pequeña va la letra. */
const cuerpoDelTipo = (tipo: string): number => (tipo.length <= 3 ? 1.15 : tipo.length <= 6 ? 1 : 0.8);
const anchoDelTipo = (tipo: string): number => anchoDeLetra(tipo, cuerpoDelTipo(tipo)) + 0.4;
const TACO = { alto: 0.42, fondo: 1.45 } as const;
const taco = (id: string, pieza: string, tipo: string, mas: Mas): Solido =>
  caja(id, pieza, ORIGEN, [anchoDelTipo(tipo), TACO.alto, TACO.fondo], 'oro', {
    impresos: [letra(tipo, cuerpoDelTipo(tipo))],
    ...mas,
  });

interface Tablilla {
  readonly id: string;
  readonly pieza: string;
  readonly dice: Escrito;
  readonly tipo: string;
  /** Dónde se pone algo que va en ella, corrido hacia la derecha y separado de su base. */
  readonly sitio: (corre: number, separado: number) => Sitio;
  /** Dónde está su taco: en el hueco, esperando en el montón o todavía en ninguna parte. */
  readonly taco: 'puesto' | { readonly espera: V3; readonly mas: Mas } | null;
  /** Si lo de detrás del hueco se suelta, porque el tipo no lo tiene. */
  readonly seSuelta: boolean;
  readonly mas: Mas;
}

/** Cómo se reparte un renglón con hueco. Si no cabe, se escribe más pequeño. */
function alRepartir([antes, despues]: readonly [string, string], tipo: string) {
  const hueco = anchoDelTipo(tipo);
  const mide = (texto: string, cuerpo: number): number => (texto === '' ? 0 : anchoDeLetra(texto, cuerpo));
  const cuerpo = Math.min(1, (ANCHO.tablilla - hueco - 0.6) / (mide(antes, 1) + mide(despues, 1) || 1));
  const [uno, otro] = [mide(antes, cuerpo), mide(despues, cuerpo)];
  const empieza = -(uno + hueco + otro) / 2;
  return {
    cuerpo,
    hueco: { ancho: hueco, x: empieza + uno + hueco / 2 },
    antes: empieza + uno / 2,
    despues: { ancho: otro + 0.1, x: empieza + uno + hueco + 0.2 + otro / 2 },
  };
}

/** Un renglón en su tablilla. Si tiene un hueco, en él va un taco, y lo de detrás es una tira aparte. */
function laTablilla({ id, pieza, dice, tipo, sitio, mas, ...suya }: Tablilla): readonly Solido[] {
  const base = (impresos: readonly Impreso[]): Solido =>
    enSuSitio(
      caja(id, pieza, ORIGEN, [ANCHO.tablilla, 0.35, TABLILLA], 'papel', { ...mas, impresos }),
      sitio(0, 0),
    );
  if (typeof dice === 'string') return [base([letra(dice, 1)])];
  const [antes, despues] = dice;
  const { cuerpo, hueco, ...va } = alRepartir(dice, tipo);
  const puesto = suya.taco === 'puesto';
  const { seSuelta } = suya;
  const { en, giro = ORIGEN } = sitio(va.despues.x + (seSuelta ? 0.8 : 0), seSuelta ? 0.85 : 0.35);
  return [
    base(antes === '' ? [] : [letra(antes, cuerpo, [va.antes, 0])]),
    enSuSitio(
      caja(`${id}/hueco`, pieza, ORIGEN, [hueco.ancho, 0.1, TACO.fondo], 'carton', {
        ...mas,
        tono: -0.5,
        impresos: puesto ? [] : [letra('T', 1.15)],
      }),
      sitio(hueco.x, 0.35),
    ),
    ...(suya.taco === null
      ? []
      : suya.taco === 'puesto'
        ? [enSuSitio(taco(`${id}/taco`, pieza, tipo, { ...mas, tono: 0 }), sitio(hueco.x, 0.45))]
        : [enSuSitio(taco(`${id}/taco`, 'deduce', tipo, suya.taco.mas), { en: suya.taco.espera })]),
    ...(despues === ''
      ? []
      : [
          enSuSitio(
            caja(`${id}/detras`, seSuelta ? 'vista' : pieza, ORIGEN, [va.despues.ancho, 0.12, 1.5], 'papel', {
              ...mas,
              impresos: [letra(despues, cuerpo)],
            }),
            { en, giro: [giro[0], seSuelta ? -5 : 0, 0] },
          ),
        ]),
  ];
}

const DE_LADO: Readonly<Record<Carril, number>> = { medir: -0.4, envolver: 0.4 };
/** Al separarse las piezas, lo de los lados se abre hacia el suyo. */
const alLado = (hacia: -1 | 1, lejos: number): Mas => ({ aparte: [hacia, 0, lejos], turno: 0.2 });

/** Dónde va cada cosa a la derecha, de atrás adelante, contando desde el borde del atril. */
const A_LA_DERECHA = {
  medir: { vista: -5.5, acaba: -3, otra: -1.1 },
  envolver: { caja: -3.6, vista: -0.95, acaba: -0.95, otra: 1 },
} as const satisfies Readonly<Record<Carril, Readonly<Record<string, number>>>>;

/** Una de las dos llamadas, con lo que necesitan saber sus partes para dibujarse. */
interface Suya extends Situacion, Avance {
  readonly z: number;
  readonly luz: (pieza: string) => number;
  readonly lejos: number;
}

interface Ficha {
  readonly en: V3;
  readonly ancho: number;
  readonly renglones: readonly string[];
  readonly letra?: 'codigo' | 'interfaz';
}
/** Una ficha con uno o dos renglones, tan grandes como quepan. */
function ficha(id: string, pieza: string, { en, ancho, renglones, ...que }: Ficha, mas: Mas): Solido {
  const cuerpo = Math.min(1.25, ...renglones.map((uno) => (ancho - 0.1) / anchoDeLetra(uno, 1)));
  return caja(id, pieza, en, [ancho, 0.35, TABLILLA * renglones.length], 'papel', {
    impresos: renglones.map((uno, i) =>
      letra(uno, cuerpo, [0, (i - (renglones.length - 1) / 2) * 1.3 * cuerpo], {
        letra: que.letra ?? 'codigo',
      }),
    ),
    ...mas,
  });
}

const Z_DEL_TIPO = -2.5;
const conHueco = ({ dice }: Pick<Renglon, 'dice'>): boolean => typeof dice !== 'string';

/** La llamada y el tipo que se deduce de ella, con un taco por cada hueco esperando encima. */
function laIzquierda(
  { carril, llamada, tipos, deducido, z, luz, lejos }: Suya,
  esperan: number,
): readonly Solido[] {
  const DE_LEJOS = alLado(-1, lejos);
  const suyos = tipos.flatMap((tipo) => (tipo === undefined ? [] : [tipo]));
  return [
    ficha(
      `${carril}/llamada`,
      'llamada',
      { en: [X[carril].izquierda, 0, z - 5.7], ancho: ANCHO.izquierda, renglones: [llamada] },
      { luz: luz('llamada'), ...DE_LEJOS },
    ),
    ...(deducido ? suyos : ['']).flatMap((tipo, i): readonly Solido[] => {
      const en: V3 = [X[carril].izquierda, 0, z + Z_DEL_TIPO + i * PASO];
      const corre = (ANCHO.izquierda - anchoDelTipo(tipo)) / 2 - 0.25;
      return [
        caja(`${carril}/deduce-${String(i)}`, 'deduce', en, [ANCHO.izquierda, 0.35, TABLILLA], 'papel', {
          luz: luz('deduce'),
          tono: -0.1,
          impresos: [deducido ? letra('T =', 1.08, [-ANCHO.izquierda / 2 + 1.2, 0]) : letra('T = ?', 1.2)],
          ...DE_LEJOS,
        }),
        ...(deducido
          ? [
              enSuSitio(
                taco(`${carril}/deduce-${String(i)}/taco`, 'deduce', tipo, {
                  luz: luz('deduce'),
                  ...(esperan > 0 && { impresos: [] }),
                  ...DE_LEJOS,
                }),
                { en: [X[carril].izquierda + corre, 0.35, en[2]] },
              ),
            ]
          : []),
      ];
    }),
  ];
}
/** El atril con la declaración, y el cajón del cuerpo debajo. */
function elAtril(suya: Suya): readonly Solido[] {
  const {
    carril,
    declaracion,
    cuerpo,
    tipos,
    deducido,
    mirados,
    falla,
    fallo,
    cajon,
    vuelta,
    z,
    luz,
    lejos,
  } = suya;
  const atril: Atril = { z, cuantos: declaracion.length, vuelta };
  const [tipo, otroTipo] = tipos;
  const comprobada = suya.caja === undefined || suya.otraPlantilla === 'comprobada';
  const EN_MEDIO: Mas = { aparte: [0, 0.9, lejos], turno: 0.35 };
  const DEL_CAJON: Mas = { aparte: [0, 0, lejos + APERTURA], turno: 0.1, luz: luz('cuerpo') };
  const delCuerpo = z + (cajon ? APERTURA : 0);

  /** Los huecos que todavía no tienen su taco, en el orden en que les toca. */
  const faltan = [
    ...declaracion.flatMap((uno, i) => (conHueco(uno) && i >= mirados ? [i] : [])),
    ...(typeof cuerpo === 'string' || cajon ? [] : [declaracion.length]),
  ];
  const corre = (ANCHO.izquierda - anchoDelTipo(tipo)) / 2 - 0.25;
  const elTacoDe = (cual: number): Tablilla['taco'] => {
    if (!deducido || otroTipo !== undefined) return null;
    const turno = faltan.indexOf(cual);
    if (turno < 0) return 'puesto';
    const alto = 0.35 + (faltan.length - turno) * TACO.alto;
    // Del montón solo se lee el de encima.
    const mas = { luz: luz('deduce'), ...alLado(-1, lejos), ...(turno > 0 && { impresos: [] }) };
    return { espera: [X[carril].izquierda + corre, alto, z + Z_DEL_TIPO], mas };
  };
  const tono = vuelta ? -0.4 : 0;

  return [
    enSuSitio(
      caja(
        `${carril}/tablero`,
        vuelta ? 'retirada' : 'sustituye',
        ORIGEN,
        [ANCHO.atril, GRUESO, fondoDe(declaracion.length)],
        'carton',
        { ...EN_MEDIO, tono: vuelta ? -0.35 : -0.15, luz: luz(vuelta ? 'retirada' : 'sustituye') * 0.6 },
      ),
      enElTablero(atril, (declaracion.length - 1) / 2),
    ),
    ...declaracion.flatMap(({ parte, dice, queda }, i) => {
      const resuelto = queda !== undefined && i < mirados && comprobada;
      const seSuelta = falla && fallo?.renglon === i && fallo.donde !== 'en otra plantilla';
      return laTablilla({
        id: `${carril}/renglon-${String(i)}`,
        pieza: parte,
        dice: resuelto ? queda.dice : dice,
        tipo: resuelto ? queda.tipo : tipo,
        sitio: (derecha, separado) => enElTablero(atril, i, derecha, GRUESO + separado),
        taco: elTacoDe(i),
        seSuelta,
        mas: { ...EN_MEDIO, tono, luz: luz(seSuelta && luz('vista') > 0 ? 'vista' : parte) },
      });
    }),
    // Las patas de atrás y los costados, para que se vea que debajo hay sitio.
    ...[-1, 1].flatMap((lado): readonly Solido[] => {
      const x = EN_MEDIO_X + lado * (ANCHO.atril / 2 - 0.2);
      const largo = fondoDe(declaracion.length) * Math.cos(CUESTA);
      return [
        caja(
          `${carril}/costado-${String(lado)}`,
          'cuerpo',
          [x, 0, z - largo / 2],
          [0.3, ALZA, largo],
          'carton',
          {
            tono: -0.3,
            aparte: [0, 0, lejos],
          },
        ),
        caja(
          `${carril}/pata-${String(lado)}`,
          'cuerpo',
          [x, ALZA, z - largo + 0.25],
          [0.3, fondoDe(declaracion.length) * Math.sin(CUESTA) - 0.15, 0.4],
          'carton',
          { tono: -0.3, aparte: [0, 0, lejos] },
        ),
      ];
    }),
    dePie(`${carril}/cajon`, 'cuerpo', [EN_MEDIO_X, 0, delCuerpo], [ANCHO.atril, ALZA - 0.05, 0.3], 'papel', {
      renglones: ['{ … }'],
      cuerpo: 1.025,
      ...DEL_CAJON,
    }),
    caja(
      `${carril}/cajon/fondo`,
      'cuerpo',
      [EN_MEDIO_X, 0.02, delCuerpo - APERTURA / 2],
      [ANCHO.atril - 0.8, 0.15, APERTURA],
      'carton',
      DEL_CAJON,
    ),
    ...laTablilla({
      id: `${carril}/cuerpo`,
      pieza: 'cuerpo',
      dice: cuerpo,
      tipo,
      sitio: (derecha, separado) => ({
        en: [EN_MEDIO_X + derecha, 0.17 + separado * 0.8, delCuerpo - APERTURA / 2 - 0.25],
      }),
      taco: typeof cuerpo === 'string' ? null : elTacoDe(declaracion.length),
      seSuelta: falla && fallo?.donde === 'en el cuerpo',
      mas: DEL_CAJON,
    }),
  ];
}

/** La otra plantilla, que hay que abrir para saber qué va en un renglón. */
function laCaja(suya: Suya): readonly Solido[] {
  const { carril, caja: otra, otraPlantilla, declaracion, z, luz, lejos } = suya;
  if (otra === undefined) return [];
  const abierta = otraPlantilla !== 'cerrada';
  const centro = z + A_LA_DERECHA.envolver.caja;
  const fondo = 3.6;
  const PARED = 1.1;
  const DE_LEJOS = alLado(1, lejos);
  const pared = (id: string, en: V3, mide: V3): Solido =>
    caja(`dentro/${id}`, 'dentro', en, mide, 'carton', { tono: 0.1, luz: luz('dentro') * 0.4, ...DE_LEJOS });
  const [pide, cuenta] = otra.pide ?? ['', ''];
  const desde = enElTablero(
    { z, cuantos: declaracion.length, vuelta: false },
    declaracion.findIndex(({ parte }) => parte === 'sustituye/fuera'),
    ANCHO.tablilla / 2,
    0.6,
  ).en;
  return [
    pared('fondo', [X[carril].derecha, 0, centro], [ANCHO.derecha, 0.2, fondo]),
    pared('atras', [X[carril].derecha, 0.2, centro - fondo / 2 + 0.15], [ANCHO.derecha, PARED, 0.3]),
    pared('delante', [X[carril].derecha, 0.2, centro + fondo / 2 - 0.15], [ANCHO.derecha, 0.4, 0.3]),
    ...[-1, 1].map((lado) =>
      pared(
        `costado-${String(lado)}`,
        [X[carril].derecha + lado * (ANCHO.derecha / 2 - 0.15), 0.2, centro],
        [0.3, PARED, fondo - 0.6],
      ),
    ),
    // La tapa lleva el nombre. Abierta, se queda de pie detrás.
    caja(
      'dentro/tapa',
      'dentro',
      abierta ? [X[carril].derecha, 1.9, centro - fondo / 2 - 0.1] : [X[carril].derecha, 0.2 + PARED, centro],
      [ANCHO.derecha, 0.25, abierta ? 1.6 : fondo],
      'papel',
      {
        ...(abierta && { giro: [50, 0, 0] satisfies V3 }),
        luz: luz('dentro'),
        impresos: [letra(otra.nombre, abierta ? 1 : 1.05)],
        ...DE_LEJOS,
      },
    ),
    ...(abierta
      ? [
          caja(
            'dentro/pide',
            'dentro/pide',
            [X[carril].derecha, 0.2, centro + 0.15],
            [ANCHO.derecha - 0.9, 0.35, 2.5],
            otra.pide === null ? 'carton' : 'papel',
            {
              luz: luz('dentro/pide'),
              tono: otra.pide === null ? -0.35 : 0,
              impresos:
                otra.pide === null
                  ? [letra('{ }', 1.2)]
                  : [
                      letra(
                        otraPlantilla === 'comprobada' ? cuenta : pide,
                        otraPlantilla === 'comprobada' ? 1.2 : 0.95,
                      ),
                    ],
              ...DE_LEJOS,
            },
          ),
        ]
      : []),
    ...flecha(
      `${carril}/hilo`,
      'dentro',
      desde,
      [X[carril].derecha - ANCHO.derecha / 2 + 0.1, 1.35, centro - 0.6],
      { arco: 0.3, tendida: abierta },
      { luz: abierta ? Math.max(0.2, luz('dentro')) : 0, ...DE_LEJOS },
    ),
  ];
}

/** El motivo, en qué acaba la plantilla y la otra función, que está esperando desde el principio. */
function laDerecha(suya: Suya): readonly Solido[] {
  const { carril, otra, leVa, fallo, falla, acaba, vuelta, declaracion, z, luz, lejos } = suya;
  const DE_LEJOS = alLado(1, lejos);
  const va = A_LA_DERECHA[carril];
  const enSuFila = (cual: 'vista' | 'acaba' | 'otra', renglones: readonly string[]): Ficha => {
    // El motivo es más estrecho, y así se lee a la vez que lo que se ha soltado.
    const ancho = cual !== 'vista' ? ANCHO.derecha : renglones.length > 1 ? 8.4 : 10.4;
    return {
      en: [X[carril].derecha - (ANCHO.derecha - ancho) / 2, 0, z + va[cual]],
      ancho,
      renglones,
      letra: cual === 'otra' ? 'codigo' : 'interfaz',
    };
  };
  /** Encima del tablero vuelto, a la altura de un renglón. */
  const enSuDorso = (renglon: number): Sitio =>
    enElTablero({ z, cuantos: declaracion.length, vuelta: false }, renglon, 0, DEBAJO + GRUESO + 0.05);
  const enMedio = (declaracion.length - 1) / 2;
  const seDescarta = leVa === 'pierde';
  const deEl = acaba === 'se retira' ? 'retirada' : 'error';
  const alAcabar =
    acaba === null
      ? []
      : [
          ficha(`${carril}/acaba`, deEl, enSuFila('acaba', [acaba]), {
            luz: luz(deEl),
            tono: -0.15,
            ...DE_LEJOS,
          }),
        ];
  const laOtra =
    otra === null
      ? []
      : [
          ficha(`${carril}/otra`, 'otra', enSuFila('otra', [otra]), {
            luz: luz('otra'),
            ...(seDescarta && { tono: -0.5, giro: [0, -6, 0] }),
            ...DE_LEJOS,
          }),
        ];
  return [
    ...(falla && fallo !== undefined && (acaba === null || vuelta || va.vista !== va.acaba)
      ? [ficha(`${carril}/vista`, 'vista', enSuFila('vista', fallo.dice), { luz: luz('vista'), ...DE_LEJOS })]
      : []),
    ...alAcabar.map((una) => (vuelta ? enSuSitio(una, enSuDorso(enMedio - 0.7)) : una)),
    ...laOtra.map((una) => {
      if (leVa === 'la llaman') return enSuSitio(una, enSuDorso(enMedio + 0.5));
      const [x, y, suZ] = una.en;
      return seDescarta ? { ...una, en: [x + 0.2, y, suZ + 1.3] satisfies V3 } : una;
    }),
  ];
}

const solidosDe = ({ llamadas, mira }: Estado): readonly Solido[] =>
  llamadas.flatMap((una) => {
    const { carril, declaracion, cuerpo, mirados, cajon, tipos } = una;
    const suya: Suya = {
      ...una,
      z: FRENTE[carril],
      luz: (pieza) => (mira === pieza ? 0.9 : 0),
      lejos: DE_LADO[carril],
    };
    const esperan =
      tipos[1] !== undefined
        ? 0
        : declaracion.filter((uno, i) => conHueco(uno) && i >= mirados).length +
          (typeof cuerpo === 'string' || cajon ? 0 : 1);
    return [...laIzquierda(suya, esperan), ...elAtril(suya), ...laCaja(suya), ...laDerecha(suya)];
  });

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
