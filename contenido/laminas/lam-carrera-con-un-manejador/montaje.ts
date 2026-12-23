/**
 * Una suma del programa y otra de un manejador que se cuela, en papel sobre silicio.
 *
 * El programa es una tira de instrucciones, y se abre por donde entra el manejador. Cada número lleva encima las sumas
 * que contiene, redondas las del programa y cuadradas las del manejador, y así se ve cuál falta. Las instrucciones y
 * los registros son los de `contar.c`, y las reglas dan el mismo total que su traza en cada sitio donde puede caer el
 * aviso. Dónde está cada cosa y cuánto mide es ilustración.
 */
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type Quien = 'programa' | 'manejador';
/** Un número, con las sumas que lleva hechas. Vale tanto como sumas tiene. */
export type Numero = readonly Quien[];
/** Lo que hay en R0: un número, la dirección de `total` o lo que hubiera antes de empezar. */
export type EnR0 = Numero | 'direccion' | 'lo de antes';

/** Las instrucciones de `main` que cuentan aquí, en su orden. */
export const INSTRUCCIONES = ['ldr', 'adds', 'movs', 'str'] as const;
type Instruccion = (typeof INSTRUCCIONES)[number];

export interface EstadoDeLaCarrera {
  /** Lo que hay en la memoria. */
  readonly total: Numero;
  readonly r0: EnR0;
  /** La suma del programa, cuando ya la ha hecho. */
  readonly r2: Numero | null;
  /** Cuántas instrucciones de `INSTRUCCIONES` se han ejecutado. */
  readonly hechas: number;
  /** A 1, no entra nadie. */
  readonly primask: 0 | 1;
  /** Si ha llegado el aviso y el manejador no ha entrado. */
  readonly pendiente: boolean;
  /** El R0 que se guardó en la pila, mientras el manejador está dentro. */
  readonly guardada: { readonly r0: EnR0 } | null;
  /** Las sumas que había en `total` y no llevaba el número que se ha escrito encima. Ya no están en ningún sitio. */
  readonly perdidas: Numero;
  /** Por dónde acaba de pasar un número. */
  readonly viaje: 'a-r0' | 'a-r2' | 'a-total' | 'del-manejador' | null;
}

/** El montaje antes de empezar. */
export const REPOSO: EstadoDeLaCarrera = {
  total: [],
  r0: 'lo de antes',
  r2: null,
  hechas: 0,
  primask: 0,
  pendiente: false,
  guardada: null,
  perdidas: [],
  viaje: null,
};

type Paso = (estado: EstadoDeLaCarrera) => EstadoDeLaCarrera;

const sumasDe = (r0: EnR0): Numero => (typeof r0 === 'string' ? [] : r0);

const EJECUTAR: Readonly<Record<Instruccion, Paso>> = {
  ldr: (estado) => ({ ...estado, r0: estado.total, viaje: 'a-r0' }),
  adds: (estado) => ({ ...estado, r2: [...sumasDe(estado.r0), 'programa'], viaje: 'a-r2' }),
  // Prepara el 0 que devuelve `main`. No tiene que ver con la suma.
  movs: (estado) => ({ ...estado, r0: [], viaje: null }),
  str: (estado) => {
    const total = estado.r2 ?? estado.total;
    return {
      ...estado,
      total,
      perdidas: estado.total.filter((quien) => !total.includes(quien)),
      viaje: 'a-total',
    };
  },
};

/** El programa ejecuta su siguiente instrucción. Con el manejador dentro está parado. */
export const seguir: Paso = (estado) => {
  const siguiente = INSTRUCCIONES[estado.hechas];
  if (siguiente === undefined || estado.guardada !== null) return estado;
  return { ...EJECUTAR[siguiente](estado), hechas: estado.hechas + 1 };
};

export const avisar: Paso = (estado) => ({ ...estado, pendiente: true, viaje: null });

/** El procesador guarda R0 con otras siete palabras y pone a correr el manejador, si PRIMASK le deja. */
export const entrar: Paso = (estado) =>
  estado.pendiente && estado.primask === 0
    ? { ...estado, pendiente: false, guardada: { r0: estado.r0 }, viaje: null }
    : estado;

/** El manejador suma. Usa R0 para la dirección de `total`, y por eso hacía falta guardarlo. */
export const sumarEnElManejador: Paso = (estado) =>
  estado.guardada === null
    ? estado
    : { ...estado, r0: 'direccion', total: [...estado.total, 'manejador'], viaje: 'del-manejador' };

/** Vuelven las ocho palabras. */
export const salir: Paso = (estado) =>
  estado.guardada === null ? estado : { ...estado, r0: estado.guardada.r0, guardada: null, viaje: null };

const puerta =
  (primask: 0 | 1): Paso =>
  (estado) => ({ ...estado, primask, viaje: null });

const seguidos =
  (...pasos: readonly Paso[]): Paso =>
  (estado) =>
    pasos.reduce((antes, paso) => paso(antes), estado);

const contar = (...pasos: readonly Paso[]): readonly EstadoDeLaCarrera[] =>
  pasos.map((_, i) => seguidos(...pasos.slice(0, i + 1))(REPOSO));

const igual: Paso = (estado) => estado;
const entera = seguidos(avisar, entrar, sumarEnElManejador);

/** Cómo está todo en cada paso de los recorridos de la lámina, con el mismo nombre y los mismos pasos. */
export const HISTORIAS: Readonly<Record<string, readonly EstadoDeLaCarrera[]>> = {
  'en-medio': contar(
    seguir,
    seguidos(avisar, entrar),
    sumarEnElManejador,
    igual,
    salir,
    seguir,
    seguidos(seguir, seguir),
  ),
  antes: contar(entera, seguidos(salir, seguir), seguir, seguidos(seguir, seguir)),
  'puerta-cerrada': contar(
    puerta(1),
    seguir,
    avisar,
    seguidos(seguir, seguir, seguir),
    puerta(0),
    seguidos(entrar, sumarEnElManejador),
  ),
};

/** Cómo está en el paso `paso`, contado desde 0, de un recorrido de la lámina. */
export function estadoDelPaso(recorrido: string, paso: number): EstadoDeLaCarrera {
  const estado = HISTORIAS[recorrido]?.[paso];
  if (estado === undefined) throw new RangeError(`La carrera no tiene el paso ${paso} de «${recorrido}»`);
  return estado;
}

/* ---- El dibujo. Delante, el programa; detrás de la puerta, el manejador; al fondo, los números ---- */

const SUELO = 0.6;
const CARTON = 0.3;
const HOJA = 0.12;
const RESALTE = 0.1;

const CRISTAL: Solido = {
  id: 'cristal',
  forma: 'caja',
  en: [0, 0, 0],
  mide: [44, SUELO, 26],
  material: 'silicio',
};

const codigo = (texto: string, en: readonly [number, number], cuerpo: number): Impreso => ({
  texto,
  en,
  cuerpo,
  letra: 'codigo',
});

/* La tira del programa. */

const TIRA_Z = 7.6;
const ANCHO_DE_INSTRUCCION = 5.6;
const ENTRE_INSTRUCCIONES = 0.8;
const PASO = ANCHO_DE_INSTRUCCION + ENTRE_INSTRUCCIONES;
const MANEJADOR: readonly [ancho: number, fondo: number] = [7.6, 4.4];
/** Lo que se aparta el resto del programa cuando el manejador se mete en medio. */
const ABERTURA = MANEJADOR[0] + ENTRE_INSTRUCCIONES;
const LARGO = INSTRUCCIONES.length * PASO;
/** Le cabe el programa abierto, y a la derecha queda sitio para su nombre. */
const LARGO_DE_LA_TIRA = LARGO + ABERTURA + 2.6;
/** Dónde empieza el programa. Está centrado, y al abrirse se va hacia los dos lados. */
const principioDe = ({ guardada }: EstadoDeLaCarrera): number =>
  -(LARGO + (guardada === null ? 0 : ABERTURA)) / 2;

const ESCRITAS: Readonly<Record<Instruccion, { readonly pieza: string; readonly texto: string }>> = {
  ldr: { pieza: 'leer', texto: 'ldr r0, [r1]' },
  adds: { pieza: 'sumar', texto: 'adds r2, r0, #1' },
  movs: { pieza: 'hueco', texto: 'movs r0, #0' },
  str: { pieza: 'escribir', texto: 'str r2, [r1]' },
};

/** Borde izquierdo de la instrucción `i`. Las que faltan por ejecutar dejan sitio al manejador si está dentro. */
const bordeDe = (i: number, estado: EstadoDeLaCarrera): number =>
  principioDe(estado) + i * PASO + (estado.guardada !== null && i >= estado.hechas ? ABERTURA : 0);

/** Si se ha leído y no se ha escrito, y nada impide que entre alguien. */
export const seCuela = ({ hechas, primask }: EstadoDeLaCarrera): boolean =>
  hechas > 0 && hechas < INSTRUCCIONES.length && primask === 0;

const alturaEnLaTira = (enElHueco: boolean): number => SUELO + CARTON + (enElHueco ? RESALTE : 0);

function programa(estado: EstadoDeLaCarrera): readonly Solido[] {
  const { hechas, guardada, viaje } = estado;
  const [desde, hasta] = [bordeDe(0, estado) + ANCHO_DE_INSTRUCCION, bordeDe(3, estado)];
  const ultima = INSTRUCCIONES.length - 1;
  return [
    {
      id: 'tira',
      pieza: 'programa',
      forma: 'caja',
      en: [0, SUELO, TIRA_Z],
      mide: [LARGO_DE_LA_TIRA, CARTON, 6.4],
      material: 'carton',
      aparte: [0, 1, 0],
      turno: 0.9,
      impresos: [codigo('main', [LARGO_DE_LA_TIRA / 2 - 2, 2.6], 0.7)],
    },
    {
      id: 'hueco',
      pieza: 'hueco',
      forma: 'caja',
      en: [(desde + hasta) / 2, SUELO + CARTON, TIRA_Z - 0.4],
      mide: [hasta - desde, RESALTE, 4.8],
      material: 'papel',
      tono: -0.6,
      luz: seCuela(estado) && viaje !== 'a-r0' ? 0.6 : 0,
      aparte: [0, 2, 0],
      turno: 0.7,
    },
    ...INSTRUCCIONES.map((instruccion, i): Solido => {
      const { pieza, texto } = ESCRITAS[instruccion];
      return {
        id: `instruccion-${instruccion}`,
        pieza,
        forma: 'caja',
        en: [
          bordeDe(i, estado) + ANCHO_DE_INSTRUCCION / 2,
          alturaEnLaTira(i > 0 && i < ultima),
          TIRA_Z - 0.4,
        ],
        mide: [ANCHO_DE_INSTRUCCION, HOJA, 2.6],
        material: 'papel',
        // Las que ya se han ejecutado se apagan un poco.
        tono: i < hechas ? -0.25 : 0.2,
        aparte: [0, 3.5, 0],
        turno: i * 0.1,
        impresos: [codigo(texto, [0, 0.6], 0.62)],
      };
    }),
    {
      id: 'por-donde-va',
      pieza: 'programa',
      forma: 'cilindro',
      en: [
        bordeDe(hechas, estado) - ENTRE_INSTRUCCIONES / 2 - (guardada === null ? 0 : ABERTURA),
        SUELO + CARTON,
        TIRA_Z + 2.65,
      ],
      mide: [0.7, 0.5, 0.7],
      material: 'cobre',
      aparte: [0, 1, 0],
      turno: 0.9,
    },
  ];
}

/* Las sumas. */

const REDONDA = 'cilindro';
const CUADRADA = 'caja';
const FORMA: Readonly<Record<Quien, typeof REDONDA | typeof CUADRADA>> = {
  programa: REDONDA,
  manejador: CUADRADA,
};
const FICHA: V3 = [1.5, 0.55, 1.5];

/** Las sumas que lleva un número, una encima de otra en el orden en que se hicieron. */
const fichas = (
  donde: string,
  pieza: string,
  [x, y, z]: V3,
  sumas: Numero,
  aparte: V3,
  turno: number,
): readonly Solido[] =>
  sumas.map((quien, i) => ({
    id: `${donde}-${i}-${quien}`,
    pieza,
    forma: FORMA[quien],
    en: [x, y + i * (FICHA[1] + 0.06), z],
    mide: FICHA,
    material: 'dato',
    luz: 0.8,
    aparte: [aparte[0], aparte[1] + (i + 1) * 0.5, aparte[2]],
    turno,
  }));

/**
 * La suma que se pisa cae de la tarjeta y se queda delante, apagada. Lleva el mismo nombre que tenía encima de `total`,
 * y así es ella la que se cae y no otra que aparece.
 */
const caidas = ({ perdidas }: EstadoDeLaCarrera): readonly Solido[] =>
  perdidas.map((quien, i) => ({
    id: `total-${i}-${quien}`,
    pieza: 'total',
    forma: FORMA[quien],
    en: [SITIO.total + i * 2, SUELO, FONDO_Z + TARJETA[1] / 2 + 1.6],
    mide: FICHA,
    material: 'papel',
    tono: -0.7,
    aparte: [0, 1, 0],
    turno: TURNO_DEL_FONDO,
  }));

/* El manejador. */

/** Detrás de la puerta, lo bastante lejos para que cerrada no le tape el nombre. */
const ESPERA: V3 = [-3.5, SUELO, -1.6];
const TURNO_DEL_FONDO = 0.5;
/** Lo que sube el fondo. Los tres pasos del manejador suben igual, y el hilo que va de ellos a `total` no se suelta. */
const SUBE: V3 = [0, 3, 0];

const sitioDelManejador = (estado: EstadoDeLaCarrera): V3 => {
  const { hechas, guardada } = estado;
  if (guardada === null) return ESPERA;
  return [
    principioDe(estado) + hechas * PASO + MANEJADOR[0] / 2,
    alturaEnLaTira(hechas > 0 && hechas < INSTRUCCIONES.length),
    TIRA_Z - 0.4,
  ];
};

function manejador(estado: EstadoDeLaCarrera): readonly Solido[] {
  const [x, y, z] = sitioDelManejador(estado);
  const dentro = estado.guardada !== null;
  return [
    {
      id: 'hoja-del-manejador',
      pieza: 'manejador',
      forma: 'caja',
      en: [x, y, z],
      mide: [MANEJADOR[0], HOJA, MANEJADOR[1]],
      material: 'papel',
      luz: dentro ? 0.5 : 0,
      aparte: [0, 2, 0],
      turno: 0.6,
      impresos: [codigo('SysTick_Handler', [0, 1.5], 0.62)],
    },
    ...(['ldr', 'adds', 'str'] as const).map((texto, i): Solido => ({
      id: `del-manejador-${texto}`,
      pieza: 'suma-del-manejador',
      forma: 'caja',
      en: [x + (i - 1) * 2.4, y + HOJA, z - 0.6],
      mide: [2.1, HOJA, 1.8],
      material: 'papel',
      tono: 0.3,
      aparte: SUBE,
      turno: TURNO_DEL_FONDO,
      impresos: [codigo(texto, [0, 0.35], 0.5)],
    })),
    {
      id: 'mastil',
      pieza: 'manejador',
      forma: 'cilindro',
      en: [ESPERA[0] - 6.4, SUELO, ESPERA[2]],
      mide: [0.16, 3, 0.16],
      material: 'papel',
      aparte: [0, 2, 0],
      turno: 0.6,
    },
    {
      id: 'aviso',
      pieza: 'manejador',
      forma: 'caja',
      en: [ESPERA[0] - 5.5, SUELO + (estado.pendiente ? 2 : 0.2), ESPERA[2]],
      mide: [1.6, 0.9, 0.08],
      material: 'papel',
      luz: estado.pendiente ? 1 : 0,
      aparte: [0, 2, 0],
      turno: 0.6,
    },
  ];
}

/* Los números, al fondo. */

const FONDO_Z = -8.6;
const TARJETA: readonly [ancho: number, fondo: number] = [6.4, 6];
const SITIO = { total: -16, r0: -5, r2: 4, pila: 15 } as const;
const SOBRE_LA_TARJETA = SUELO + CARTON;

const enLetra = (r0: EnR0 | null): string => {
  if (r0 === null || r0 === 'lo de antes') return '';
  return r0 === 'direccion' ? '0x20000000' : String(r0.length);
};

/** Una tarjeta con su nombre, su número y las sumas que lleva. */
function numero(donde: 'total' | 'r0' | 'r2', pieza: string, valor: EnR0 | null): readonly Solido[] {
  const texto = enLetra(valor);
  const x = SITIO[donde];
  return [
    {
      id: donde,
      pieza,
      forma: 'caja',
      en: [x, SUELO, FONDO_Z],
      mide: [TARJETA[0], CARTON, TARJETA[1]],
      material: donde === 'total' ? 'electrodo' : 'carton',
      aparte: SUBE,
      turno: TURNO_DEL_FONDO,
      impresos: [
        codigo(donde === 'total' ? 'total' : donde.toUpperCase(), [-1.6, 2.2], 0.98),
        ...(texto === ''
          ? []
          : [codigo(texto, texto.length > 1 ? [0, 0.9] : [2, 1.9], texto.length > 1 ? 0.75 : 1.6)]),
      ],
    },
    ...fichas(
      donde,
      pieza,
      [x, SOBRE_LA_TARJETA, FONDO_Z - 1.2],
      sumasDe(valor ?? 'lo de antes'),
      SUBE,
      TURNO_DEL_FONDO,
    ),
  ];
}

const PALABRA = 0.22;

function pila({ guardada }: EstadoDeLaCarrera): readonly Solido[] {
  const bandeja: Solido = {
    id: 'pila',
    pieza: 'copia',
    forma: 'caja',
    en: [SITIO.pila, SUELO, FONDO_Z],
    mide: [TARJETA[0], CARTON, TARJETA[1]],
    material: 'carton',
    aparte: [0, 1, 0],
    turno: 0.8,
    impresos: [codigo('Pila', [0, 2.35], 1.05)],
  };
  if (guardada === null) return [bandeja];
  const arriba = SOBRE_LA_TARJETA + 7 * PALABRA;
  const texto = enLetra(guardada.r0);
  return [
    bandeja,
    {
      id: 'otras-siete',
      pieza: 'copia',
      forma: 'caja',
      en: [SITIO.pila, SOBRE_LA_TARJETA, FONDO_Z - 0.4],
      mide: [5, PALABRA * 0.8, 4],
      material: 'papel',
      tono: -0.2,
      copias: { cuantas: [1, 7, 1], paso: [1, PALABRA, 1] },
      aparte: [0, 2, 0],
      turno: 0.7,
    },
    {
      id: 'r0-guardada',
      pieza: 'copia',
      forma: 'caja',
      en: [SITIO.pila, arriba, FONDO_Z - 0.4],
      mide: [5, PALABRA * 0.8, 4],
      material: 'papel',
      luz: 0.5,
      aparte: [0, 4, 0],
      turno: 0.6,
      impresos: [codigo(texto === '' ? 'R0' : `R0 = ${texto}`, [0, 1.3], 0.7)],
    },
    ...fichas(
      'pila',
      'copia',
      [SITIO.pila, arriba + PALABRA, FONDO_Z - 1],
      sumasDe(guardada.r0),
      [0, 4, 0],
      0.6,
    ),
  ];
}

/** El camino del número que se acaba de mover. */
function hilo(estado: EstadoDeLaCarrera): readonly Solido[] {
  const { viaje } = estado;
  if (viaje === null) return [];
  const borde = TARJETA[0] / 2 - 0.5;
  const y = SOBRE_LA_TARJETA;
  const [xManejador, yManejador, zManejador] = sitioDelManejador(estado);
  const CAMINOS: Readonly<Record<typeof viaje, { pieza: string; en: V3; hasta: V3; arco: number }>> = {
    'a-r0': {
      pieza: 'leer',
      en: [SITIO.total + borde, y, FONDO_Z],
      hasta: [SITIO.r0 - borde, y, FONDO_Z],
      arco: 1.6,
    },
    'a-r2': {
      pieza: 'sumar',
      en: [SITIO.r0 + borde, y, FONDO_Z],
      hasta: [SITIO.r2 - borde, y, FONDO_Z],
      arco: 1.2,
    },
    'a-total': {
      pieza: 'escribir',
      en: [SITIO.r2 - borde, y, FONDO_Z - 2.4],
      hasta: [SITIO.total + borde, y, FONDO_Z - 2.4],
      arco: 4,
    },
    'del-manejador': {
      pieza: 'suma-del-manejador',
      en: [xManejador + 2.4, yManejador + 2 * HOJA, zManejador - 0.6],
      hasta: [SITIO.total + borde, y, FONDO_Z + 1],
      // Bajo, para que no cruce por delante de R0.
      arco: 2,
    },
  };
  const { pieza, en, hasta, arco } = CAMINOS[viaje];
  return [
    {
      id: `viaje-${viaje}`,
      pieza,
      forma: 'hilo',
      en,
      hasta,
      radio: 0.09,
      arco,
      material: 'papel',
      luz: 1,
      aparte: SUBE,
      turno: TURNO_DEL_FONDO,
    },
  ];
}

const laPuerta = ({ primask }: EstadoDeLaCarrera): Solido => ({
  id: 'puerta',
  pieza: 'puerta',
  forma: 'caja',
  // Cerrada se levanta entre el manejador y el programa. Abierta es un listón en el suelo.
  en: [0, SUELO, 3.4],
  mide: [LARGO_DE_LA_TIRA, primask === 1 ? 2.6 : 0.3, 0.4],
  material: 'papel',
  luz: primask,
  aparte: [0, 1, 0],
  turno: 0.8,
});

export const montaje = (estado: EstadoDeLaCarrera): Montaje => ({
  metros: 1e-4,
  pose: { mira: [1, 2.2, 1.2], distancia: 85, grados: -14, altura: 48 },
  solidos: [
    CRISTAL,
    ...programa(estado),
    laPuerta(estado),
    ...manejador(estado),
    ...numero('total', 'total', estado.total),
    ...caidas(estado),
    ...numero('r0', 'copia', estado.r0),
    ...numero('r2', 'sumar', estado.r2),
    ...pila(estado),
    ...hilo(estado),
  ],
});
