/**
 * A la izquierda, una calle con las dos funciones en las puntas y la llamada en medio, que se va con la que gana. Al lado de
 * cada función está la caja con lo que pide. Los nombres de los conceptos son tapas. Al quitarlas van quedando fichas, que son
 * las preguntas sueltas. Cada pregunta tiene su color, y si está escrita en otra línea, otro tono.
 *
 * Entre las dos cajas se compara, en una tabla. Un renglón es una manera de cumplir una de las condiciones: a la izquierda van
 * sus fichas y a la derecha hay un hueco por cada cosa que pide la otra. La ficha que vale se mete en el hueco, y si no la hay
 * se queda vacío.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  exigenciasDe,
  laQueVale,
  loCumple,
  loQuePone,
  manerasDe,
  pideTodoLoDe,
  quienGana,
  SITUACIONES,
  sonLaMisma,
} from './situaciones.ts';
import type { Condicion, Cual, Ficha, Situacion } from './situaciones.ts';

type DeQuien = 'corto' | 'otra';
interface Tabla {
  /** De cuál son las maneras. Los huecos son lo que pide la contraria. */
  readonly de: DeQuien;
  /** Cuántos renglones se han probado. Con `null` no se han puesto ni los huecos. */
  readonly probados: 0 | 1 | 2 | null;
}
export interface Estado extends Situacion {
  /** Hasta dónde se ha abierto `Corto`. Con 0 solo se ve su nombre, y con `SIN_NOMBRES`, todas las fichas. */
  readonly abierto: 0 | 1 | 2 | 3 | 4 | 5;
  /** Si la caja de la otra función sigue con la tapa puesta. */
  readonly cerrada: boolean;
  /** Si las fichas dicen lo que contesta el tipo de la llamada en vez de la línea de la que salen. */
  readonly contesta: boolean;
  readonly tabla: Tabla | null;
  /** Lo que se ha averiguado ya de cada función. */
  readonly sabe: 'nada' | 'si sirven' | 'lo de la otra' | 'lo de las dos';
  readonly acaba: boolean;
  readonly mira: string | null;
}

const [CERRADO, SUS_PARTES, PARADO, OTRO_CONCEPTO, SIN_ENTERO, SIN_NOMBRES] = [0, 1, 2, 3, 4, 5] as const;
const DE_CORTO = { de: 'corto', probados: 2 } as const;

export const REPOSO: Estado = {
  ...SITUACIONES['contra-entero'],
  abierto: SIN_NOMBRES,
  cerrada: false,
  contesta: false,
  tabla: DE_CORTO,
  sabe: 'lo de las dos',
  acaba: true,
  mira: null,
};

type Cambios = Partial<Omit<Estado, keyof Situacion | 'mira'>>;
type Paso = readonly [mira: string, cambios?: Cambios];
/** Mientras no se diga otra cosa, está todo abierto, sirven las dos y no se ha comparado nada. */
const pasos = (cual: Cual, ...suyos: readonly Paso[]): readonly Estado[] =>
  suyos.map(([mira, cambios]) => ({
    ...REPOSO,
    ...SITUACIONES[cual],
    tabla: null,
    sabe: 'si sirven',
    acaba: false,
    ...cambios,
    mira,
  }));

/** Los pasos de comparar. Primero las maneras de la otra contra lo que pide `Corto`, y después al revés. */
const AL_REVES: Paso = ['rival', { tabla: { de: 'otra', probados: 2 }, sabe: 'lo de la otra' }];
const PRIMERA: Paso = ['primera', { tabla: { de: 'corto', probados: 1 }, sabe: 'lo de la otra' }];
const SEGUNDA: Paso = ['segunda', { tabla: DE_CORTO, sabe: 'lo de las dos' }];
const LAS_DOS_A_LA_VEZ: Paso = ['primera', { tabla: DE_CORTO, sabe: 'lo de las dos' }];
const EMPATE: Paso = ['resultado', { tabla: DE_CORTO, sabe: 'lo de las dos', acaba: true }];
const GANA: Paso = ['funciones', { tabla: DE_CORTO, sabe: 'lo de las dos', acaba: true }];
const desmontar = (mira: string, abierto: Estado['abierto'], tabla: Tabla | null = null): Paso => [
  mira,
  { abierto, tabla, cerrada: true, sabe: 'nada' },
];

export const estadoDelPaso = pasosDe<Estado>({
  'desmontar-corto': pasos(
    'desmontar-corto',
    desmontar('corto', CERRADO),
    desmontar('y', SUS_PARTES),
    desmontar('tamano', PARADO),
    desmontar('numero', OTRO_CONCEPTO),
    desmontar('entero', SIN_ENTERO),
    desmontar('coma', SIN_NOMBRES),
    desmontar('o', SIN_NOMBRES, { de: 'corto', probados: null }),
  ),
  'contra-entero': pasos(
    'contra-entero',
    ['llamada', { contesta: true }],
    AL_REVES,
    ['corto', { tabla: { de: 'corto', probados: 0 }, sabe: 'lo de la otra' }],
    PRIMERA,
    SEGUNDA,
    EMPATE,
  ),
  'contra-numero': pasos('contra-numero', ['rival'], AL_REVES, PRIMERA, SEGUNDA, GANA),
  'solo-enteros': pasos('solo-enteros', ['corto'], AL_REVES, LAS_DOS_A_LA_VEZ, GANA),
  'con-un-double': pasos(
    'con-un-double',
    ['llamada', { contesta: true, sabe: 'nada' }],
    ['y', { contesta: true }],
    ['funciones', { contesta: true, acaba: true }],
  ),
  'con-un-texto': pasos(
    'con-un-texto',
    ['llamada', { contesta: true, sabe: 'nada' }],
    ['funciones', { contesta: true }],
    ['resultado', { contesta: true, acaba: true }],
  ),
  'sin-condicion': pasos('sin-condicion', ['rival'], AL_REVES, LAS_DOS_A_LA_VEZ, GANA),
  'piden-lo-mismo': pasos('piden-lo-mismo', ['corto'], AL_REVES, LAS_DOS_A_LA_VEZ, EMPATE),
  'escrito-a-mano': pasos('escrito-a-mano', ['rival'], AL_REVES, LAS_DOS_A_LA_VEZ, EMPATE),
  encerrado: pasos('encerrado', ['y'], AL_REVES, LAS_DOS_A_LA_VEZ, EMPATE),
  'ocho-bytes': pasos('ocho-bytes', ['rival'], AL_REVES, LAS_DOS_A_LA_VEZ, EMPATE),
  'mediano-dentro': pasos('mediano-dentro', ['tamano'], AL_REVES, LAS_DOS_A_LA_VEZ, GANA),
  'sin-coma': pasos('sin-coma', ['coma'], AL_REVES, PRIMERA, SEGUNDA, EMPATE),
  'al-reves': pasos('al-reves', ['y'], AL_REVES, LAS_DOS_A_LA_VEZ, GANA),
}) satisfies EstadoDelPaso<Estado>;

/* Las medidas ------------------------------------------------------------------------------------------ */

const SUELO = 0.4;
/** Lo que mide de fondo una tarjeta con dos renglones, y lo que se separan. */
const DE_DOS_RENGLONES = 3.3;
const RENGLON = 1.65;
/** Lo menos que mide una letra para que se lea también en el papel, la del nombre de una caja abierta y el aire de los lados. */
const SE_LEE = 1.53;
const EN_LA_TIRA = 1.46;
const AIRE = 0.55;
const FICHA = { ancho: 7.4, alto: 0.6 } as const;
const HUECO = 7.8;
/** Los signos de las cajas, y las palabras que unen lo que va en la tabla. */
const [SIGNO, NEXO] = [2.2, 1.5];
const JUNTA = 0.2;
const MARGEN = 0.4;
const TIRA = 1.7;
/** La calle mide de ancho lo que va de 0 a `CALLE`, y a su derecha está lo demás. */
const CALLE = 13.3;
const [IZQUIERDA, DERECHA] = [13.9, 42.9];
/** De atrás adelante: la caja de `Corto`, la tabla y la caja de la otra función. */
const DE_CORTO_Z = {
  detras: -11.9,
  delante: -3.7,
  tira: -10.8,
  dentro: -9.6,
  deDentro: -8.6,
  fichas: -5.75,
} as const;
const TABLA_Z = { cabecera: -2.4, renglones: [0.55, 4.4], fondo: 3.7 } as const;
const DE_LA_OTRA_Z = { detras: 6.7, delante: 12.6, tira: 7.7, fichas: 10.65 } as const;
/** El carril de la izquierda de la tabla, donde va la «o» que une los renglones. */
const CARRIL = 2;
const PANTALLA = { izquierda: 32.6, ancho: 10.3 } as const;
/** Dónde está cada función en su calle, dónde se para la llamada y lo que miden de fondo sus tarjetas. */
const EN_LA_CALLE = {
  corto: { funcion: -10, llamada: -6.2 },
  otra: { funcion: 10.7, llamada: 6.9 },
  medio: 0.35,
  fondo: 3.7,
} as const;

interface Renglon {
  readonly dice: string;
  readonly letra: NonNullable<Impreso['letra']>;
}
const codigo = (dice: string): Renglon => ({ dice, letra: 'codigo' });
const palabras = (dice: string): Renglon => ({ dice, letra: 'interfaz' });
/** Lo que mide un renglón con la letra de uno. La de las palabras es más estrecha que la del código. */
const loQueMide = ({ dice, letra: cual }: Renglon): number =>
  anchoDeLetra(dice, 1) * (cual === 'interfaz' ? 0.78 : 1);

/** Unos renglones en medio de un ancho, con la letra tan grande como quepa y sin pasar de `tope`. */
const escritos = (
  renglones: readonly Renglon[],
  ancho: number,
  tope: number = SE_LEE,
  [x, z]: readonly [number, number] = [0, 0],
): readonly Impreso[] =>
  renglones.flatMap((uno, i) =>
    uno.dice === ''
      ? []
      : [
          letra(
            uno.dice,
            Math.min(tope, (ancho - AIRE) / loQueMide(uno)),
            [x, z + (i - (renglones.length - 1) / 2) * RENGLON],
            { letra: uno.letra },
          ),
        ],
  );

interface Cartulina {
  readonly mide: readonly [ancho: number, fondo: number];
  readonly renglones: readonly Renglon[];
  readonly tope?: number;
  /** Lo que se aparta el letrero hacia el fondo, para que no lo tape lo que tenga delante. */
  readonly sube?: number;
  readonly grosor?: number;
  readonly material?: Material;
}
const cartulina = (
  id: string,
  pieza: string,
  en: V3,
  { mide: [ancho, fondo], renglones, tope, sube = 0, grosor = 0.35, material = 'papel' }: Cartulina,
  mas: Mas = {},
): Solido =>
  caja(id, pieza, en, [ancho, grosor, fondo], material, {
    impresos: escritos(renglones, ancho, tope, [0, -sube]),
    ...mas,
  });

/* Las fichas ------------------------------------------------------------------------------------------- */

/**
 * El color dice qué se pregunta. Ninguno es de metal, que cambia según dónde esté, y todos son claros, para que la letra sea
 * negra también después de encenderse.
 */
const COLORES = new Map<string, readonly [Material, tono: number]>([
  ['entero', ['laca', 1]],
  ['con coma', ['oxido', 0]],
  ['sin coma', ['oxido', -0.6]],
  ['≤ 4 bytes', ['ceramica', -0.85]],
  ['≤ 8 bytes', ['ceramica', -0.3]],
  ['bool(…)', ['resina', 0]],
]);
/** La pregunta de `Entero` copiada en la línea de la función es del mismo color y más oscura, porque no es la misma. */
const colorDe = (ficha: Ficha): readonly [Material, tono: number] => {
  const [material, tono] = COLORES.get(loQuePone(ficha)) ?? ['papel', 0];
  return [material, ficha.linea === 16 ? 0.4 : tono];
};
const deLaLinea = (ficha: Ficha): readonly Renglon[] => [
  palabras(loQuePone(ficha)),
  palabras(`línea ${String(ficha.linea)}`),
];
/** Un rótulo negro que se enciende se queda después con la letra oscura, así que ese no se enciende nunca. */
const luzEn = (material: Material, luz: number): number => (material === 'resina' ? 0 : luz);

/** Lo que va en una caja, con su sitio de izquierda a derecha. */
interface Puesta {
  readonly x: number;
  readonly ancho: number;
}
interface DeFicha extends Puesta {
  readonly clase: 'ficha';
  readonly ficha: Ficha;
  /** El concepto que solo tiene dentro esa ficha, si está hecha así. */
  readonly nombre: string | null;
}
interface DeSigno extends Puesta {
  readonly clase: 'signo';
  readonly dice: '&&' | '||';
}
interface DeCaja extends Puesta {
  readonly clase: 'caja';
  readonly nombre: string;
  readonly dentro: readonly (DeFicha | DeSigno)[];
}
type Suelta = DeFicha | DeSigno;

const acabaEn = (cosas: readonly Puesta[], desde: number): number => {
  const ultima = cosas.at(-1);
  return ultima === undefined ? desde : ultima.x + ultima.ancho / 2;
};
const ENCERRADA = 21.4;

/** Las fichas y los signos de una condición, sin cajas: los nombres que queden dentro se ven en su ficha. */
function sueltas(condicion: Condicion, desde: number, nombre: string | null = null): readonly Suelta[] {
  switch (condicion.clase) {
    case 'suelta':
    case 'encerrada': {
      const ancho = condicion.clase === 'suelta' ? FICHA.ancho : ENCERRADA;
      return [{ clase: 'ficha', ficha: condicion, nombre, x: desde + ancho / 2, ancho }];
    }
    case 'nombre':
      return sueltas(condicion.es, desde, condicion.nombre);
    case '&&':
    case '||': {
      const antes = sueltas(condicion.partes[0], desde);
      return [
        ...antes,
        ...trasElSigno(condicion.clase, acabaEn(antes, desde), (x) => sueltas(condicion.partes[1], x)),
      ];
    }
  }
}
function trasElSigno<Cosa>(
  dice: DeSigno['dice'],
  desde: number,
  loDeDespues: (desde: number) => readonly Cosa[],
): readonly (Cosa | DeSigno)[] {
  const signo: DeSigno = { clase: 'signo', dice, x: desde + JUNTA + SIGNO / 2, ancho: SIGNO };
  return [signo, ...loDeDespues(desde + SIGNO + 2 * JUNTA)];
}
/** Lo mismo, con cada concepto en su caja. Es lo que hay al abrir la de `Corto`. */
function conCajas(condicion: Condicion, desde: number): readonly (Suelta | DeCaja)[] {
  switch (condicion.clase) {
    case 'suelta':
    case 'encerrada':
      return sueltas(condicion, desde);
    case 'nombre': {
      const dentro = sueltas(condicion.es, desde + MARGEN);
      const ancho = acabaEn(dentro, desde) + MARGEN - desde;
      return [{ clase: 'caja', nombre: condicion.nombre, dentro, x: desde + ancho / 2, ancho }];
    }
    case '&&':
    case '||': {
      const antes = conCajas(condicion.partes[0], desde);
      return [
        ...antes,
        ...trasElSigno(condicion.clase, acabaEn(antes, desde), (x) => conCajas(condicion.partes[1], x)),
      ];
    }
  }
}

/* Lo que se aparta al separar las piezas ------------------------------------------------------------------ */

const DE_LA_CALLE: Mas = { aparte: [-1.6, 0, 0], turno: 0.2 };
const DE_LA_CAJA: Mas = { aparte: [0, 0, -3.6], turno: 0.2 };
const DE_LA_DE_DENTRO: Mas = { aparte: [0, 1, -3], turno: 0.3 };
/** Hacia delante además de hacia arriba, para no tapar el nombre que tienen detrás. */
const DE_LAS_FICHAS: Mas = { aparte: [0, 2.2, -1.5], turno: 0.45 };
const DE_LA_TABLA: Mas = { aparte: [0, 0.4, 0], turno: 0.35 };
const DE_LOS_RENGLONES: Mas = { aparte: [0, 1.8, 0], turno: 0.45 };
const DE_LO_DE_DELANTE: Mas = { aparte: [0, 0, 2.4], turno: 0.2 };
const DE_SUS_FICHAS: Mas = { aparte: [0, 1.4, 3.6], turno: 0.45 };

interface Escena extends Estado {
  readonly luz: (pieza: string) => number;
}
/** Una ficha en su caja. Si se le pregunta al tipo, en vez de la línea pone lo que contesta. */
function ficha(
  id: string,
  pieza: string,
  en: V3,
  una: DeFicha,
  { contesta, valor }: Estado,
  mas: Mas,
): Solido {
  const [material, tono] = colorDe(una.ficha);
  const abajo = contesta
    ? palabras(loCumple(valor, una.ficha) ? 'sí' : 'no')
    : palabras(`línea ${String(una.ficha.linea)}`);
  const arriba =
    una.ficha.clase === 'encerrada'
      ? palabras('bool( Numero && ≤ 4 bytes )')
      : palabras(loQuePone(una.ficha));
  return cartulina(
    id,
    pieza,
    en,
    { mide: [una.ancho, DE_DOS_RENGLONES], renglones: [arriba, abajo], grosor: FICHA.alto, material },
    { ...mas, tono, luz: luzEn(material, mas.luz ?? 0) },
  );
}
const signo = (id: string, pieza: string, en: V3, dice: string, mas: Mas): Solido =>
  cartulina(
    id,
    pieza,
    en,
    { mide: [SIGNO, 2.1], renglones: [codigo(dice)], grosor: 0.5, material: 'carton' },
    mas,
  );

/** La tapa de una caja. Puesta la cubre entera, y quitada queda recogida al fondo con el nombre. */
interface Tapa extends Puesta {
  readonly altura: number;
  readonly detras: number;
  readonly delante: number;
  readonly tira: number;
  readonly puesta: boolean;
  /** Lo que abulta puesta. La de fuera, más que las que tapa. */
  readonly grosor: number;
  readonly nombre: Renglon;
}
const tapa = (
  id: string,
  pieza: string,
  { x, ancho, altura, detras, delante, tira, puesta, grosor, nombre }: Tapa,
  mas: Mas,
): Solido =>
  cartulina(
    id,
    pieza,
    [x, altura, puesta ? (detras + delante) / 2 : tira],
    {
      mide: [ancho - 0.3, puesta ? delante - detras - 0.3 : TIRA],
      renglones: [nombre],
      tope: puesta ? 2.1 : EN_LA_TIRA,
      sube: puesta ? 0 : 0.12,
      grosor: puesta ? grosor : 0.5,
    },
    mas,
  );

/* Las partes del dibujo ---------------------------------------------------------------------------------- */

/** De qué pieza es la caja de cada concepto que puede ir dentro de `Corto`. */
const PIEZA_DEL_NOMBRE = new Map([
  ['Entero', 'entero'],
  ['Mediano', 'tamano'],
]);
const PIEZA_DE_LA_LINEA = new Map([
  [5, 'entero'],
  [7, 'coma'],
]);
const piezaDe = (una: Ficha): string => {
  if (una.clase === 'encerrada') return 'y';
  return una.pregunta === 'sin coma' ? 'coma' : (PIEZA_DE_LA_LINEA.get(una.linea) ?? 'tamano');
};

/** La caja de `Corto`, con lo que lleva dentro hasta donde se haya abierto. */
function laDeCorto(escena: Escena): readonly Solido[] {
  const { corto, abierto, luz } = escena;
  const { detras, delante, tira, dentro, deDentro, fichas: z } = DE_CORTO_Z;
  const cosas = conCajas(corto, IZQUIERDA + MARGEN);
  const ancho = acabaEn(cosas, IZQUIERDA) + MARGEN - IZQUIERDA;
  const entera: Puesta = { x: IZQUIERDA + ancho / 2, ancho };
  const deFicha = (una: DeFicha, altura: number): Solido => {
    const pieza = piezaDe(una.ficha);
    const mas: Mas = { ...DE_LAS_FICHAS, luz: luz(pieza) };
    const id = `corto/linea-${String(una.ficha.linea)}`;
    const falta =
      (una.ficha.linea === 11 && abierto < PARADO) ||
      (una.ficha.linea === 5 && abierto < SIN_ENTERO) ||
      (una.ficha.linea === 7 && abierto < SIN_NOMBRES);
    if (!falta) return ficha(id, pieza, [una.x, altura, z], una, escena, mas);
    return cartulina(
      id,
      pieza,
      [una.x, altura, z],
      {
        mide: [una.ancho, DE_DOS_RENGLONES],
        renglones: [una.nombre === null ? palabras(loQuePone(una.ficha)) : codigo(una.nombre)],
        grosor: FICHA.alto,
      },
      mas,
    );
  };
  const deSigno = (uno: DeSigno, altura: number): Solido => {
    const pieza = uno.dice === '&&' ? 'y' : 'o';
    return signo(`corto/${pieza}`, pieza, [uno.x, altura, z], uno.dice, {
      ...DE_LAS_FICHAS,
      luz: luz(pieza),
    });
  };
  return [
    caja(
      'corto/suelo',
      'corto',
      [entera.x, 0, (detras + delante) / 2],
      [ancho, SUELO, delante - detras],
      'carton',
      {
        ...DE_LA_CAJA,
        luz: luz('corto') * 0.5,
      },
    ),
    tapa(
      'corto/tapa',
      'corto',
      {
        ...entera,
        altura: SUELO,
        detras,
        delante,
        tira,
        puesta: abierto === CERRADO,
        grosor: 1.9,
        nombre: codigo('Corto'),
      },
      { ...DE_LA_CAJA, luz: luz('corto') },
    ),
    ...cosas.flatMap((cosa): readonly Solido[] => {
      if (cosa.clase === 'ficha') return [deFicha(cosa, SUELO)];
      if (cosa.clase === 'signo') return [deSigno(cosa, SUELO)];
      const pieza = PIEZA_DEL_NOMBRE.get(cosa.nombre) ?? 'numero';
      return [
        caja(
          `corto/${pieza}/suelo`,
          pieza,
          [cosa.x, SUELO, (dentro + delante - 0.25) / 2],
          [cosa.ancho, 0.3, delante - 0.25 - dentro],
          'carton',
          { ...DE_LA_DE_DENTRO, tono: 0.2, luz: luz(pieza) * 0.5 },
        ),
        tapa(
          `corto/${pieza}/tapa`,
          pieza,
          {
            x: cosa.x,
            ancho: cosa.ancho,
            altura: SUELO + 0.3,
            detras: dentro,
            delante: delante - 0.25,
            tira: deDentro,
            puesta: abierto < OTRO_CONCEPTO,
            grosor: 0.75,
            nombre: codigo(cosa.nombre),
          },
          { ...DE_LA_DE_DENTRO, luz: luz(pieza) },
        ),
        ...cosa.dentro.map((una) =>
          una.clase === 'ficha' ? deFicha(una, SUELO + 0.3) : deSigno(una, SUELO + 0.3),
        ),
      ];
    }),
  ];
}

/** La caja de la otra función. Es toda de la misma pieza. */
function laDeLaOtra(escena: Escena): readonly Solido[] {
  const { otra, cerrada } = escena;
  const { detras, delante, tira, fichas: z } = DE_LA_OTRA_Z;
  const luz = escena.luz('rival');
  const suyas = otra === null ? [] : sueltas(otra, IZQUIERDA + MARGEN);
  const nombre =
    otra === null
      ? palabras('no pide nada')
      : otra.clase === 'nombre'
        ? codigo(otra.nombre)
        : codigo('is_integral_v<T>');
  const ancho = Math.max(acabaEn(suyas, IZQUIERDA) + MARGEN - IZQUIERDA, loQueMide(nombre) * 1.4 + 1.2, 11);
  const entera: Puesta = { x: IZQUIERDA + ancho / 2, ancho };
  // Con una sola ficha queda en medio de la caja.
  const seCorre = entera.x - (IZQUIERDA + MARGEN + acabaEn(suyas, IZQUIERDA)) / 2;
  return [
    caja(
      'otra/suelo',
      'rival',
      [entera.x, 0, (detras + delante) / 2],
      [ancho, SUELO, delante - detras],
      'carton',
      {
        ...DE_LO_DE_DELANTE,
        luz: luz * 0.5,
      },
    ),
    tapa(
      'otra/tapa',
      'rival',
      { ...entera, altura: SUELO, detras, delante, tira, puesta: cerrada, grosor: 1.3, nombre },
      { ...DE_LO_DE_DELANTE, luz },
    ),
    ...suyas.map((una, i) => {
      const en: V3 = [una.x + seCorre, SUELO, z];
      return una.clase === 'ficha'
        ? ficha(`otra/ficha-${String(i)}`, 'rival', en, una, escena, { ...DE_SUS_FICHAS, luz })
        : signo(`otra/signo-${String(i)}`, 'rival', en, una.dice, { ...DE_SUS_FICHAS, luz });
    }),
  ];
}

/** La tabla de cada paso: de quién son las maneras y qué pide la contraria. */
interface Cuentas {
  readonly maneras: ReturnType<typeof manerasDe>;
  readonly exigencias: ReturnType<typeof exigenciasDe>;
}
const cuentasDe = ({ corto, otra, tabla }: Estado, de: DeQuien): Cuentas => {
  const [suya, contraria] = de === 'corto' ? [corto, otra] : [otra, corto];
  return {
    // Una que no pide nada se cumple de una manera, y en ella no hace falta ninguna ficha.
    maneras: suya === null ? [[]] : manerasDe(suya),
    exigencias: tabla?.probados === null ? [] : exigenciasDe(contraria),
  };
};
const xDeFicha = (k: number): number =>
  IZQUIERDA + CARRIL + FICHA.ancho / 2 + k * (FICHA.ancho + NEXO + JUNTA);
const xDeHueco = (k: number, cuantos: number): number =>
  DERECHA - 0.3 - HUECO / 2 - (cuantos - 1 - k) * (HUECO + NEXO + JUNTA);

const nexo = (id: string, pieza: string, en: V3, dice: 'y' | 'o', luz: number): Solido =>
  cartulina(
    id,
    pieza,
    en,
    { mide: [NEXO, NEXO], renglones: [palabras(dice)], grosor: 0.1 },
    { ...DE_LOS_RENGLONES, luz },
  );

/** Lo que pone encima de la tabla. Con un renglón debajo se lee «un Corto es… y Entero pide…». */
function laCabecera(escena: Escena): readonly Solido[] {
  const { tabla, otra, luz } = escena;
  if (tabla === null) return [];
  const deCorto = tabla.de === 'corto';
  const { exigencias } = cuentasDe(escena, tabla.de);
  const nombre = otra?.clase === 'nombre' ? otra.nombre : null;
  const es = deCorto ? 'un Corto es' : nombre === null ? 'la otra admite' : `un ${nombre} es`;
  const pide = !deCorto
    ? 'Corto pide'
    : otra === null
      ? 'la otra no pide nada'
      : `${nombre ?? 'la otra'} pide`;
  const mide = (texto: string): number => loQueMide(palabras(texto)) * SE_LEE + 0.8;
  const huecos = exigencias.length * (HUECO + NEXO + JUNTA) - NEXO - JUNTA + 0.6;
  const derecha = tabla.probados === null ? 0 : Math.max(mide(pide), huecos);
  const izquierda = DERECHA - IZQUIERDA - derecha - (derecha === 0 ? 0 : JUNTA);
  const letrero = (id: string, pieza: string, x: number, ancho: number, dice: string): Solido =>
    cartulina(
      id,
      pieza,
      [x, 0, TABLA_Z.cabecera],
      { mide: [ancho, 1.9], renglones: [palabras(dice)], grosor: 0.6 },
      { ...DE_LOS_RENGLONES, luz: luz(pieza) },
    );
  return [
    letrero('cabecera/es', deCorto ? 'corto' : 'rival', IZQUIERDA + izquierda / 2, izquierda, es),
    ...(derecha === 0
      ? []
      : [letrero('cabecera/pide', deCorto ? 'rival' : 'corto', DERECHA - derecha / 2, derecha, pide)]),
  ];
}

/** La ficha de una caja de la que ha salido una de la tabla. */
function enSuCaja(laCaja: readonly Solido[], una: Ficha): Extract<Solido, { mide: V3 }> | undefined {
  const texto = una.clase === 'encerrada' ? 'bool( ' : loQuePone(una);
  const suya = laCaja.find(
    ({ id, impresos }) =>
      /(linea|ficha)-\d+$/u.test(id) && impresos?.some((uno) => uno.texto.startsWith(texto)),
  );
  return suya !== undefined && 'mide' in suya ? suya : undefined;
}

const PIEZA_DEL_RENGLON = ['primera', 'segunda'] as const;

/** Los renglones de una de las dos comparaciones. Las fichas que no se usan esperan dentro de las de su caja. */
function losRenglones(escena: Escena, de: DeQuien, laCaja: readonly Solido[]): readonly Solido[] {
  const { tabla, luz } = escena;
  const esta = tabla?.de === de;
  const { maneras, exigencias } = cuentasDe(escena, de);
  const deCorto = de === 'corto';
  const centro = (DERECHA + IZQUIERDA) / 2;
  const encima = SUELO + 0.06;
  return maneras.flatMap((manera, i): readonly Solido[] => {
    const z = TABLA_Z.renglones[i] ?? 0;
    const pieza = deCorto ? (PIEZA_DEL_RENGLON[i] ?? 'segunda') : 'rival';
    const suLuz = luz(pieza);
    const id = `${de}-${String(i)}`;
    if (!esta) {
      return manera.flatMap((una, k): readonly Solido[] => {
        const origen = enSuCaja(laCaja, una);
        if (origen === undefined) return [];
        const [x, y, deZ] = origen.en;
        const [material, tono] = colorDe(una);
        return [
          caja(
            `${id}/ficha-${String(k)}`,
            pieza,
            [x, y + 0.03, deZ],
            [FICHA.ancho * 0.9, FICHA.alto * 0.8, DE_DOS_RENGLONES * 0.9],
            material,
            {
              tono,
              ...(origen.aparte !== undefined && { aparte: origen.aparte }),
              ...(origen.turno !== undefined && { turno: origen.turno }),
            },
          ),
        ];
      });
    }
    const probado = tabla.probados !== null && i < tabla.probados;
    const valen = probado ? exigencias.map((exigencia) => laQueVale(manera, exigencia)) : [];
    return [
      caja(id, pieza, [centro, 0, z], [DERECHA - IZQUIERDA, SUELO, TABLA_Z.fondo], 'carton', {
        ...DE_LA_TABLA,
        tono: 0.2,
        luz: suLuz * 0.5,
        impresos:
          manera.length === 0
            ? escritos([palabras('cualquier'), palabras('tipo')], FICHA.ancho, SE_LEE, [
                xDeFicha(0) - centro,
                0,
              ])
            : [],
      }),
      ...(i > 0
        ? [
            nexo(
              `${de}/o-${String(i)}`,
              deCorto ? 'o' : 'rival',
              [IZQUIERDA + CARRIL / 2 + 0.05, SUELO, z - (TABLA_Z.renglones[1] - TABLA_Z.renglones[0]) / 2],
              'o',
              luz(deCorto ? 'o' : 'rival'),
            ),
          ]
        : []),
      ...exigencias.map((exigencia, k) =>
        cartulina(
          `${id}/hueco-${String(k)}`,
          pieza,
          [xDeHueco(k, exigencias.length), SUELO, z],
          {
            mide: [HUECO, 3.55],
            // Lleno no pone nada, porque ya lo pone la ficha que lleva encima.
            renglones:
              valen[k] !== undefined
                ? []
                : exigencia.length === 1
                  ? exigencia.flatMap(deLaLinea)
                  : exigencia.map((una, n) => palabras(n === 0 ? loQuePone(una) : `o ${loQuePone(una)}`)),
            grosor: 0.06,
            material: 'resina',
          },
          DE_LA_TABLA,
        ),
      ),
      // Los «y» de `Corto` son su `&&`, estén entre sus fichas o entre lo que pide.
      ...exigencias
        .slice(1)
        .map((_, k) =>
          nexo(
            `${id}/pide-y-${String(k)}`,
            deCorto ? 'rival' : 'y',
            [xDeHueco(k, exigencias.length) + (HUECO + NEXO + JUNTA) / 2, SUELO, z],
            'y',
            luz(deCorto ? 'rival' : 'y'),
          ),
        ),
      ...manera
        .slice(1)
        .map((_, k) =>
          nexo(
            `${id}/y-${String(k)}`,
            deCorto ? 'y' : 'rival',
            [xDeFicha(k) + (FICHA.ancho + NEXO + JUNTA) / 2, SUELO, z],
            'y',
            luz(deCorto ? 'y' : 'rival'),
          ),
        ),
      ...manera.flatMap((una, k): readonly Solido[] => {
        const [material, tono] = colorDe(una);
        const hueco = valen.findIndex((vale) => vale !== undefined && sonLaMisma(vale, una));
        return [
          caja(
            `${id}/sitio-${String(k)}`,
            pieza,
            [xDeFicha(k), SUELO, z],
            [FICHA.ancho, 0.05, DE_DOS_RENGLONES],
            'carton',
            { ...DE_LA_TABLA, tono: -0.25 },
          ),
          cartulina(
            `${id}/ficha-${String(k)}`,
            pieza,
            [hueco === -1 ? xDeFicha(k) : xDeHueco(hueco, exigencias.length), encima, z],
            {
              mide: [FICHA.ancho, DE_DOS_RENGLONES],
              renglones: deLaLinea(una),
              grosor: FICHA.alto,
              material,
            },
            { ...DE_LOS_RENGLONES, tono, luz: luzEn(material, suLuz) },
          ),
        ];
      }),
    ];
  });
}

/** Las dos funciones en su calle, la llamada, y la pantalla con lo que sale. */
function laCalle(escena: Escena): readonly Solido[] {
  const { corto, otra, valor, sabe, acaba, luz } = escena;
  const x = CALLE / 2;
  const comparada = {
    corto: sabe === 'lo de las dos',
    otra: sabe === 'lo de la otra' || sabe === 'lo de las dos',
  };
  const [sirveCorto, sirveOtra] = [loCumple(valor, corto), loCumple(valor, otra)];
  const queSeSabe = (cual: DeQuien, sirve: boolean): string => {
    if (sabe === 'nada') return '';
    if (!comparada[cual]) return sirve ? 'sirve' : 'no sirve';
    const loPide = cual === 'corto' ? pideTodoLoDe(corto, otra) : pideTodoLoDe(otra, corto);
    return loPide ? 'lo pide todo' : 'le falta algo';
  };
  const funcion = (cual: DeQuien, dice: string, sirve: boolean): Solido => {
    const seRetira = sabe !== 'nada' && !sirve;
    return cartulina(
      `funcion-${cual}`,
      'funciones',
      [x, SUELO, EN_LA_CALLE[cual].funcion],
      {
        mide: [CALLE - 0.3, EN_LA_CALLE.fondo],
        renglones: [codigo(dice), palabras(queSeSabe(cual, sirve))],
        grosor: 0.5,
      },
      { ...DE_LA_CALLE, luz: luz('funciones'), tono: seRetira ? -0.25 : 0, giro: [0, seRetira ? 7 : 0, 0] },
    );
  };
  const gana = quienGana(escena);
  const seVaCon =
    acaba && (gana === 'corto' || gana === 'otra') ? EN_LA_CALLE[gana].llamada : EN_LA_CALLE.medio;
  const deLaOtra =
    otra === null ? 'ver(auto)' : otra.clase === 'nombre' ? `ver(${otra.nombre} auto)` : 'ver(T)';
  const { detras, delante } = DE_LA_OTRA_Z;
  const centro = PANTALLA.izquierda + PANTALLA.ancho / 2;
  return [
    caja('calle', 'funciones', [x, 0, 0.35], [CALLE, SUELO, 24.5], 'carton', { ...DE_LA_CALLE, tono: -0.12 }),
    caja('calle/raya', 'llamada', [x, SUELO, 0.35], [0.6, 0.05, 17.6], 'resina', DE_LA_CALLE),
    funcion('corto', 'ver(Corto auto)', sirveCorto),
    funcion('otra', deLaOtra, sirveOtra),
    cartulina(
      'llamada',
      'llamada',
      [x, SUELO, seVaCon],
      {
        mide: [CALLE - 0.6, EN_LA_CALLE.fondo],
        renglones: [codigo(`ver(${valor.dice})`), palabras(`${valor.es}, ${String(valor.bytes)} bytes`)],
        grosor: 0.9,
        material: 'dato',
      },
      { ...DE_LA_CALLE, luz: 0 },
    ),
    caja(
      'pantalla/marco',
      'resultado',
      [centro, 0, (detras + delante) / 2],
      [PANTALLA.ancho, 0.5, delante - detras],
      'aluminio',
      { ...DE_LO_DE_DELANTE, luz: luz('resultado') },
    ),
    cartulina(
      'pantalla',
      'resultado',
      [centro, 0.5, (detras + delante) / 2],
      {
        mide: [PANTALLA.ancho - 0.7, delante - detras - 0.7],
        renglones: acaba ? LO_QUE_SALE[gana].map(codigo) : [],
        grosor: 0.12,
        material: 'resina',
      },
      DE_LO_DE_DELANTE,
    ),
  ];
}
/** Lo que escribe el programa, o el principio del error de Clang si no compila. */
export const LO_QUE_SALE: Readonly<Record<ReturnType<typeof quienGana>, readonly string[]>> = {
  corto: ['la de Corto'],
  otra: ['la otra'],
  ambigua: ['error: call', "to 'ver' is", 'ambiguous'],
  ninguna: ['error: no', 'matching', 'function'],
};

function solidos(estado: Estado): readonly Solido[] {
  const { mira } = estado;
  const escena: Escena = { ...estado, luz: (pieza) => (mira === pieza ? 1 : 0) };
  const [deCorto, deLaOtra] = [laDeCorto(escena), laDeLaOtra(escena)];
  return [
    ...laCalle(escena),
    ...deCorto,
    ...deLaOtra,
    ...laCabecera(escena),
    ...losRenglones(escena, 'corto', deCorto),
    ...losRenglones(escena, 'otra', deLaOtra),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -8, altura: 57 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
